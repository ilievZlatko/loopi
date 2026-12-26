/// Where the profile circle leads.
enum SettingsPage: Hashable {
    case settings, city, theme, sources
    case account, name, password
    case licence(Licence)
}
