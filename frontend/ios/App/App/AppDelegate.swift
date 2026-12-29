import ShopifyCheckoutSheetKit
import UIKit
import LocalAuthentication
import Security
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ShopifyCheckoutPlugin())
        bridge?.registerPluginInstance(BioLoginPlugin())
    }
}

@objc(ShopifyCheckoutPlugin)
class ShopifyCheckoutPlugin: CAPPlugin, CAPBridgedPlugin, CheckoutDelegate {
    let identifier = "ShopifyCheckoutPlugin"
    let jsName = "ShopifyCheckout"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "present", returnType: CAPPluginReturnPromise)]
    private var pending: CAPPluginCall?
    private var sheet: UIViewController?
    private var completed = false

    @objc func present(_ call: CAPPluginCall) {
        guard let text = call.getString("url"), let url = URL(string: text) else {
            call.reject("Missing checkout URL")
            return
        }
        DispatchQueue.main.async {
            guard let host = self.bridge?.viewController, self.pending == nil else {
                call.reject("Checkout is already open")
                return
            }
            self.pending = call
            self.completed = false
            self.sheet = ShopifyCheckoutSheetKit.present(checkout: url, from: host, delegate: self)
        }
    }

    private func close(error: String? = nil) {
        sheet?.dismiss(animated: true)
        if let error = error, !completed {
            pending?.reject(error)
        } else {
            pending?.resolve(["completed": completed])
        }
        pending = nil
        sheet = nil
    }

    func checkoutDidComplete(event: CheckoutCompletedEvent) { completed = true }
    func checkoutDidCancel() { close() }
    func checkoutDidFail(error: CheckoutError) { close(error: "Checkout failed. Please try again.") }
}

@objc(BioLoginPlugin)
class BioLoginPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "BioLoginPlugin"
    let jsName = "BioLogin"
    let pluginMethods = ["status", "save", "unlock", "clear", "openSettings"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private let item: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "com.grosgo.app.login",
        kSecAttrAccount as String: "customer"
    ]

    @objc func status(_ call: CAPPluginCall) {
        let context = LAContext()
        var error: NSError?
        let available = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
        call.resolve(["available": available, "face": context.biometryType == .faceID,
                      "needsSetup": error?.code == LAError.biometryNotEnrolled.rawValue,
                      "locked": error?.code == LAError.biometryLockout.rawValue])
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openSettingsURLString) else {
                call.reject("Cannot open settings")
                return
            }
            UIApplication.shared.open(url, options: [:]) { opened in
                if opened { call.resolve() } else { call.reject("Cannot open settings") }
            }
        }
    }

    @objc func clear(_ call: CAPPluginCall) {
        let result = SecItemDelete(item as CFDictionary)
        guard result == errSecSuccess || result == errSecItemNotFound else {
            call.reject("Cannot remove login")
            return
        }
        call.resolve()
    }

    @objc func save(_ call: CAPPluginCall) {
        guard let token = call.getString("token"),
              let access = SecAccessControlCreateWithFlags(nil,
                kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .biometryCurrentSet, nil) else {
            call.reject("Login unavailable")
            return
        }
        let context = LAContext()
        context.localizedFallbackTitle = ""
        context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics,
                               localizedReason: "Enable biometric login for GrosGo") { success, _ in
            guard success else { call.reject("Authentication cancelled"); return }
            var query = self.item
            query[kSecAttrAccessControl as String] = access
            query[kSecValueData as String] = Data(token.utf8)
            guard SecItemAdd(query as CFDictionary, nil) == errSecSuccess else {
                call.reject("Cannot save login")
                return
            }
            call.resolve()
        }
    }

    @objc func unlock(_ call: CAPPluginCall) {
        DispatchQueue.global(qos: .userInitiated).async {
            var query = self.item
            let context = LAContext()
            context.localizedReason = "Sign in to GrosGo"
            context.localizedFallbackTitle = ""
            query[kSecUseAuthenticationContext as String] = context
            query[kSecReturnData as String] = true
            var result: CFTypeRef?
            guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
                  let data = result as? Data, let token = String(data: data, encoding: .utf8) else {
                call.reject("Login unavailable")
                return
            }
            call.resolve(["token": token])
        }
    }
}
