import LoopiCore
import Testing

struct LicenceTextTests {
    @Test func `joins the lines of a paragraph`() {
        let file = """
            ----------------
               1. Definitions.

                  "License" shall mean the terms
                  and conditions for use.

            ================
              * LICENSE (MIT):
                * https://example.org
            """
        #expect(
            LicenceText.reflowed(file) == """
                1. Definitions.

                "License" shall mean the terms and conditions for use.

                * LICENSE (MIT):

                * https://example.org
                """)
    }
}
