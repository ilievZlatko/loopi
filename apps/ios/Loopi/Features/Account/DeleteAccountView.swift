import LoopiCore
import LoopiDesign
import SwiftUI

/// Asks before the account is gone for good.
struct DeleteAccountView: View {
    @State private var height: CGFloat = 320
    @State private var isDeleting = false
    @State private var problem: SignInProblem?
    @Environment(AccountModel.self) private var account
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.l) {
                Text(.accountDeleteQuestion)
                    .textStyle(.titlePlace)
                    .accessibilityAddTraits(.isHeader)
                Text(.accountDeleteText)
                    .textStyle(.rowMedium)
                    .foregroundStyle(.textSub)
                if let problem { ProblemLabel(text: problem.textInside) }
                VStack(spacing: Space.m) {
                    Button(.accountDeleteKeep) { dismiss() }
                        .buttonStyle(.main)
                    Button {
                        isDeleting = true
                    } label: {
                        HStack(spacing: Space.s) {
                            if isDeleting { ProgressView() } else { IconView(.trash, size: 20) }
                            Text(.accountDelete)
                        }
                    }
                    .buttonStyle(.quiet)
                }
                .controlSize(.large)
                .disabled(isDeleting)
            }
            .padding(Space.xl)
            .padding(.top, Space.s)
            .onGeometryChange(for: CGFloat.self) {
                $0.size.height
            } action: {
                height = $0
            }
        }
        .scrollBounceBehavior(.basedOnSize)
        .foregroundStyle(.textInk)
        .presentationDetents([.height(height)])
        .presentationBackground { Rectangle().fill(.surfaceBase) }
        .presentationDragIndicator(.visible)
        .interactiveDismissDisabled(isDeleting)
        .task(id: isDeleting) {
            guard isDeleting else { return }
            problem = nil
            do {
                try await account.delete()
                dismiss()
            } catch {
                problem = (error as? LoopiError).map(SignInProblem.init) ?? .unavailable
            }
            isDeleting = false
        }
    }
}
