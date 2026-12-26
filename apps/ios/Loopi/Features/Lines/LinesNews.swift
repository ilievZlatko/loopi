/// Whether we know which lines are live now.
enum LinesNews {
    case known
    /// The lines are a copy, and the answer is on its way.
    case checking
    /// There is no answer: what we have is a copy, or was true some time ago.
    case missing
}
