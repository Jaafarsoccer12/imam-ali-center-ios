import SwiftUI
import WebKit

/// The reader runs the same packaged articles and controls as the Windows preview.
/// There is no system URL handler or fallback to an online copy of a page.
struct DetailReader: View {
    let url: URL
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text("Imam Ali Center").font(.headline)
                Spacer()
                Button { dismiss() } label: {
                    Text("Done").font(.body.weight(.semibold))
                        .padding(.horizontal, 15).frame(minWidth: 60, minHeight: 48)
                        .background(CenterInk.accent.opacity(0.08), in: Capsule())
                        .contentShape(Rectangle())
                }.buttonStyle(.plain)
            }
            .foregroundStyle(CenterInk.ink).padding(.horizontal, 18).padding(.top, 8)
            Divider()
            LocalArticle(route: url)
        }
        .background(CenterInk.paper)
        .presentationBackground(CenterInk.paper)
        .presentationDragIndicator(.visible)
    }
}

private struct LocalArticle: UIViewRepresentable {
    let route: URL
    @Environment(\.colorScheme) private var colorScheme

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.userContentController.add(context.coordinator, name: "copyText")
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.isOpaque = false
        view.overrideUserInterfaceStyle = colorScheme == .dark ? .dark : .light
        view.backgroundColor = UIColor(CenterInk.paper)
        view.scrollView.backgroundColor = UIColor(CenterInk.paper)
        view.allowsLinkPreview = false
        guard let entry = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Content"),
              var parts = URLComponents(url: entry, resolvingAgainstBaseURL: false) else {
            view.loadHTMLString("<p>Center information could not be loaded. Call (571) 444-3578.</p>", baseURL: nil)
            return view
        }
        view.configuration.userContentController.addScriptMessageHandler(CenterForms(document: entry),
            contentWorld: .page, name: "centerForms")
        parts.fragment = "reader=" + route.absoluteString
        if let url = parts.url {
            context.coordinator.document = entry
            view.loadFileURL(url, allowingReadAccessTo: entry.deletingLastPathComponent())
        }
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {
        view.overrideUserInterfaceStyle = colorScheme == .dark ? .dark : .light
    }

    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
        view.stopLoading()
        view.configuration.userContentController.removeScriptMessageHandler(forName: "centerForms", contentWorld: .page)
        view.configuration.userContentController.removeScriptMessageHandler(forName: "copyText")
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        var document: URL?

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let frame = action.targetFrame, let url = action.request.url else {
                decisionHandler(.cancel)
                return
            }
            if frame.isMainFrame {
                let entry = url.isFileURL && url.standardizedFileURL.path == document?.standardizedFileURL.path
                decisionHandler(entry || (document == nil && url.absoluteString == "about:blank") ? .allow : .cancel)
            } else {
                // No third-party player or other subframe in the iOS reader.
                decisionHandler(.cancel)
            }
        }

        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            guard message.name == "copyText", message.frameInfo.isMainFrame,
                  let source = message.webView?.url, source.isFileURL, source.path == document?.path,
                  let text = message.body as? String, !text.isEmpty, text.utf8.count <= 64_000 else { return }
            UIPasteboard.general.setItems([["public.utf8-plain-text": text]], options: [
                .localOnly: true, .expirationDate: Date().addingTimeInterval(600)
            ])
        }
    }
}

// Requests are initiated by the local form only after the visitor reviews it.
// Do not load the website's scripts or allow it to choose the destination.
private final class DeclineRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

@MainActor
private final class CenterForms: NSObject, WKScriptMessageHandlerWithReply {
    private let document: URL
    private let session: URLSession

    init(document: URL) {
        self.document = document
        let config = URLSessionConfiguration.ephemeral
        config.httpCookieStorage = nil
        config.urlCredentialStorage = nil
        config.urlCache = nil
        config.timeoutIntervalForRequest = 25
        config.timeoutIntervalForResource = 45
        session = URLSession(configuration: config, delegate: DeclineRedirects(), delegateQueue: nil)
        super.init()
    }

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, let source = message.webView?.url,
              source.isFileURL, source.path == document.path,
              let body = message.body as? [String: Any], let action = body["action"] as? String,
              let request = makeRequest(action: action, body: body) else {
            replyHandler(nil, "Check the request and consent fields.")
            return
        }
        Task {
            do {
                let (data, response) = try await session.data(for: request)
                guard let http = response as? HTTPURLResponse, http.mimeType == "application/json",
                      response.url == request.url, data.count <= 1_000_000,
                      let result = try JSONSerialization.jsonObject(with: data) as? [String: Any]
                else { throw URLError(.badServerResponse) }
                if !(200..<300).contains(http.statusCode) || result["error"] != nil
                    || result["ok"] as? Bool == false || result["success"] as? Bool == false {
                    replyHandler(nil, result["error"] as? String ?? "IAC could not verify your request.")
                    return
                }
                if action == "verify" {
                    guard let image = result["image"] as? String,
                          ["png", "jpeg", "bmp", "webp"].contains(where: { image.hasPrefix("data:image/\($0);base64,") }),
                          let id = result["id"] as? String, !id.isEmpty
                    else { throw URLError(.cannotParseResponse) }
                    replyHandler(["image": image, "id": id], nil)
                } else {
                    guard result["received"] as? Bool == true,
                          let delivery = result["delivery"] as? String, ["inbox", "email"].contains(delivery),
                          let reference = result["reference"] as? String,
                          !reference.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                          reference.count <= 64
                    else { throw URLError(.badServerResponse) }
                    replyHandler(["received": true, "reference": reference], nil)
                }
            } catch {
                replyHandler(nil, action == "verify" ? "Verification is unavailable. Check your connection." :
                    "No confirmation received. Check with the Center before trying again.")
            }
        }
    }

    private func makeRequest(action: String, body: [String: Any]) -> URLRequest? {
        let base = URL(string: "https://imamalicenter.org/api/")!
        if action == "verify" { return URLRequest(url: base.appendingPathComponent("captcha")) }
        guard ["inquiry", "service"].contains(action),
              let payload = body["payload"] as? [String: Any],
              let requestID = payload["id"] as? String, UUID(uuidString: requestID) != nil,
              payload["marketingConsent"] is Bool,
              payload["policyConsent"] as? Bool == true,
              payload["checkout"] == nil,
              let code = payload["captchaAnswer"] as? String, code.count == 5,
              let id = payload["captchaId"] as? String, !id.isEmpty,
              let fields = payload["fields"] as? [String: String], !fields.isEmpty,
              let data = try? JSONSerialization.data(withJSONObject: payload), data.count <= 100_000
        else { return nil }
        let service = action == "service"
        if service {
            guard payload["consent"] as? Bool == true, let kind = payload["service"] as? String,
                  ["marriage", "divorce", "funeral", "consultation", "rent-a-hall", "membership",
                   "religious-question"].contains(kind) else { return nil }
        } else {
            guard let kind = payload["type"] as? String,
                  ["page", "volunteer", "contact", "newsletter"].contains(kind) else { return nil }
        }
        var request = URLRequest(url: base.appendingPathComponent(service ? "service-requests" : "public-inquiries"))
        request.httpMethod = "POST"
        request.setValue("https://imamalicenter.org", forHTTPHeaderField: "Origin")
        if service && payload["extras"] == nil {
            // Match the Center’s questionnaire format, without file attachments.
            let boundary = "IAC-" + UUID().uuidString
            let header = "--" + boundary + "\r\nContent-Disposition: form-data; name=\"request\"\r\n\r\n"
            request.setValue("multipart/form-data; boundary=" + boundary, forHTTPHeaderField: "Content-Type")
            var multipart = Data(header.utf8)
            multipart.append(data)
            multipart.append(Data(("\r\n--" + boundary + "--\r\n").utf8))
            request.httpBody = multipart
        } else {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = data
        }
        return request
    }
}
