import LoopiCore
import Synchronization

final class MemoryVault: SessionVault {
    private let session = Mutex<Session?>(nil)

    func read() -> Session? { session.withLock { $0 } }
    func write(_ session: Session?) { self.session.withLock { $0 = session } }
}
