/// Where copies lie, by how long they are of use.
enum CopyFolder: String {
    /// A city's lines and stops: one file each, renewed all the time.
    case lists
    /// One day of a line or a stop: of no use when the day is over.
    case days
}
