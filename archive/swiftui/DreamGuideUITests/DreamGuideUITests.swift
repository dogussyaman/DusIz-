import XCTest

final class DreamGuideUITests: XCTestCase {
    override func setUpWithError() throws {
        continueAfterFailure = false
    }

    func testMainTabNavigationSmoke() throws {
        let app = XCUIApplication()
        app.launch()

        let entryTab = app.buttons["tab_dreamEntry"]
        XCTAssertTrue(entryTab.waitForExistence(timeout: 5))
        entryTab.tap()

        let historyTab = app.buttons["tab_dreamHistory"]
        XCTAssertTrue(historyTab.exists)
        historyTab.tap()

        let profileTab = app.buttons["tab_profile"]
        XCTAssertTrue(profileTab.exists)
        profileTab.tap()

        let homeTab = app.buttons["tab_home"]
        XCTAssertTrue(homeTab.exists)
        homeTab.tap()
    }
}
