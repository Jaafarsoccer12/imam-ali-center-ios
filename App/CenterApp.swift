import SwiftUI

@main
struct CenterApp: App {
    init() {
        // Let current versions of iOS choose the tab material and placement.
        if #available(iOS 26.0, *) { return }
        let tabBar = UITabBarAppearance()
        tabBar.configureWithOpaqueBackground()
        tabBar.backgroundColor = UIColor(CenterInk.paper)
        tabBar.shadowColor = UIColor(CenterInk.line)
        let metrics = UIFontMetrics(forTextStyle: .caption1)
        for layout in [tabBar.stackedLayoutAppearance, tabBar.inlineLayoutAppearance, tabBar.compactInlineLayoutAppearance] {
            layout.normal.iconColor = UIColor(CenterInk.muted)
            layout.normal.titleTextAttributes = [
                .foregroundColor: UIColor(CenterInk.muted),
                .font: metrics.scaledFont(for: .systemFont(ofSize: 12, weight: .medium), maximumPointSize: 14)
            ]
            layout.selected.iconColor = UIColor(CenterInk.accent)
            layout.selected.titleTextAttributes = [
                .foregroundColor: UIColor(CenterInk.accent),
                .font: metrics.scaledFont(for: .systemFont(ofSize: 12, weight: .bold), maximumPointSize: 14)
            ]
        }
        UITabBar.appearance().standardAppearance = tabBar
        UITabBar.appearance().scrollEdgeAppearance = tabBar
    }

    var body: some Scene {
        WindowGroup { CenterShell() }
    }
}

enum CenterInk {
    static let paper = adaptive(light: 0xF1F4FA, dark: 0x0C1526)
    static let ink = adaptive(light: 0x21324B, dark: 0xE1EAFB)
    static let muted = adaptive(light: 0x53627A, dark: 0xB2BFD5)
    static let accent = adaptive(light: 0x223D68, dark: 0xBBD2F4)
    static let onAccent = adaptive(light: 0xFFFFFF, dark: 0x10213E)
    static let wash = adaptive(light: 0xE7EDF7, dark: 0x20334F)
    static let line = adaptive(light: 0xD3DDEB, dark: 0x34445E)
    static let gold = adaptive(light: 0x896022, dark: 0xE4BF76)
    static let cover = Color(uiColor: rgb(0x142747))

    private static func adaptive(light: UInt32, dark: UInt32) -> Color {
        Color(uiColor: UIColor { traits in
            rgb(traits.userInterfaceStyle == .dark ? dark : light)
        })
    }

    private static func rgb(_ hex: UInt32) -> UIColor {
        UIColor(red: CGFloat((hex >> 16) & 255) / 255,
                green: CGFloat((hex >> 8) & 255) / 255,
                blue: CGFloat(hex & 255) / 255, alpha: 1)
    }
}

enum CenterTab: String {
    case home = "Home", programs = "Programs", explore = "Explore", visit = "Visit"
}

private struct CenterPage: Identifiable {
    let url: URL
    var id: String { url.absoluteString }
}
func centerURL(_ path: String) -> URL {
    URL(string: path, relativeTo: URL(string:"https://imamalicenter.org/")!)!.absoluteURL
}

struct CenterShell: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var tab = CenterTab.home
    @State private var detail: CenterPage?
    @State private var prayer = false
    @Environment(\.dynamicTypeSize) private var typeSize
    var body: some View {
        TabView(selection: $tab) {
            HomeScreen(open: route, programs: { tab = .programs }, prayer: { prayer = true })
                .tag(CenterTab.home)
                .tabItem { Label("Home", systemImage: "house") }
            ProgramsScreen(open: route).tag(CenterTab.programs)
                .tabItem { Label("Programs", systemImage: "calendar") }
            ExploreScreen(open: route).tag(CenterTab.explore)
                .tabItem { Label("Explore", systemImage: "square.grid.2x2") }
            VisitScreen(open: route).tag(CenterTab.visit)
                .tabItem { Label("Visit", systemImage: "mappin.and.ellipse") }
        }
        .background(CenterInk.paper)
        .tint(CenterInk.accent)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.2), value: tab)
        .sheet(item: $detail) { page in DetailReader(url: page.url) }
        .sheet(isPresented: $prayer) {
            VStack(spacing: 0) {
                HStack {
                    if !typeSize.isAccessibilitySize { Text("Daily prayer").font(.headline) }
                    Spacer()
                    Button { prayer = false } label: {
                        Text("Done").font(.body.weight(.semibold))
                            .padding(.horizontal, 15).frame(minHeight: 48)
                            .background(CenterInk.accent.opacity(0.08), in: Capsule())
                    }.buttonStyle(.plain)
                }.padding(.horizontal, 18).padding(.vertical, 5)
                Divider()
                PrayerScreen { url in
                    prayer = false
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.45) { route(url) }
                }
            }.foregroundStyle(CenterInk.ink).background(CenterInk.paper)
                .presentationDragIndicator(.visible).padding(.top, 10).presentationBackground(CenterInk.paper)
        }
    }
    private func route(_ url: URL) {
        let host = url.host?.lowercased()
        if host == "imamalicenter.org" || host == "www.imamalicenter.org" {
            let path = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            switch (path, url.fragment ?? "") {
            case ("prayer-times", ""), ("", "prayer-times"): prayer = true
            case ("", "programs"): tab = .programs
            case ("contact", ""), ("", "contact"): tab = .visit
            case ("", ""), ("", "home"): tab = .home
            default: detail = CenterPage(url: url)
            }
        }
    }
}
