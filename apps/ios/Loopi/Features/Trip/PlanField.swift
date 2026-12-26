/// The end of a trip that the rider is choosing.
enum PlanField: Hashable, Identifiable {
    case from, to

    var id: Self { self }
}
