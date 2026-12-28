import XCTest
@testable import DreamGuide

final class AppEnvironmentTests: XCTestCase {
    func testUnconfiguredEnvironmentUsesMockServices() {
        let env = AppEnvironment(
            kind: .development,
            brandDisplayName: AppConstants.Brand.defaultDisplayName,
            supabaseURL: nil,
            supabaseAnonKey: nil
        )

        XCTAssertFalse(env.isSupabaseConfigured)
        XCTAssertTrue(env.usesMockServices)
    }

    func testPlaceholderKeyIsTreatedAsUnconfigured() {
        let env = AppEnvironment(
            kind: .development,
            brandDisplayName: AppConstants.Brand.defaultDisplayName,
            supabaseURL: URL(string: "https://example.supabase.co"),
            supabaseAnonKey: "PLACEHOLDER_KEY"
        )

        XCTAssertFalse(env.isSupabaseConfigured)
        XCTAssertTrue(env.usesMockServices)
    }

    func testValidConfigurationDisablesMockMode() {
        let env = AppEnvironment(
            kind: .production,
            brandDisplayName: AppConstants.Brand.defaultDisplayName,
            supabaseURL: URL(string: "https://project.supabase.co"),
            supabaseAnonKey: "public-anon-value"
        )

        XCTAssertTrue(env.isSupabaseConfigured)
        XCTAssertFalse(env.usesMockServices)
    }
}
