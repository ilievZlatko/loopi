import LoopiCore
import LoopiDesign
import SwiftUI

/// Home: what leaves soon from the stop nearest to the rider.
struct NowView: View {
    let city: City

    @Environment(NowModel.self) private var model
    @Environment(RiderLocation.self) private var location
    @Environment(\.scenePhase) private var scenePhase
    @State private var isChoosingStop = false
    @State private var attempt = 0
    @State private var width: CGFloat = 0

    var body: some View {
        TimelineView(.periodic(from: .now, by: 5)) { timeline in
            content(at: timeline.date)
        }
        .onGeometryChange(for: CGFloat.self) {
            $0.size.width
        } action: {
            width = $0
        }
        .toolbar {
            // What the bell and the profile circle leave.
            NowTitle(stop: shownStop, width: max(0, width - 2 * Space.l - 2 * Size.button)) {
                isChoosingStop = true
            }
        }
        .sheet(isPresented: $isChoosingStop) {
            if case .loaded(let answer, let place) = model.phase {
                StopChoice(
                    stops: answer.stops, isNearRider: place == .nearRider, chosen: model.stopID,
                    choose: model.pick
                )
                .limitedTextSize()
            }
        }
        .followingRider()
        .task(id: Work(question: question, attempt: attempt)) {
            if let question { await model.keepUpdating(question) }
        }
    }

    /// Nothing to ask while the app is away, or a first position may still come.
    private var question: NowModel.Question? {
        guard scenePhase == .active, location.position != nil || !location.isLooking else {
            return nil
        }
        return .init(city: city, position: location.position)
    }

    private var shownStop: Stop? {
        guard case .loaded(let answer, _) = model.phase else { return nil }
        return answer.stops.first { $0.id == model.stopID }?.stop
    }

    @ViewBuilder private func content(at now: Date) -> some View {
        switch model.phase {
        case .loading:
            loading
        case .failed(let error):
            failed(error)
        case .loaded(let answer, let place):
            if let stop = answer.current(at: now).stop(chosen: model.stopID, at: now) {
                if answer.hasRunOut(at: stop.id, now: now) {
                    // Offline for long, or back in the app after hours.
                    if let error = model.refreshError { failed(error) } else { loading }
                } else {
                    NowScreen(
                        city: city, stop: stop, place: place, answer: answer,
                        refreshError: model.refreshError, now: now
                    )
                    .refreshable {
                        if let question { await model.load(question) }
                    }
                }
            }
        }
    }

    private var loading: some View {
        VStack(spacing: 0) {
            WhereToBar(city: city)
                .padding(.horizontal, Space.l)
                .padding(.top, Space.s)
            NowLoading()
        }
    }

    private func failed(_ error: LoopiError) -> some View {
        VStack(spacing: 0) {
            WhereToBar(city: city)
            LoadFailedView(error: error) {
                model.startOver()
                attempt += 1
            }
            .frame(maxHeight: .infinity)
        }
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
    }

    private struct Work: Hashable {
        let question: NowModel.Question?
        let attempt: Int
    }
}
