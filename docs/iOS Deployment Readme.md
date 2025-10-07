# iOS Deployment Readme

## 1. Before We Start
- **You need a Mac computer.** Apple only lets you build iOS apps on macOS. If you only have Windows, borrow a Mac or use a cloud Mac service.
- **Have an internet connection** so you can download tools.
- **Have a credit card.** Apple charges $99/year for a developer account.

## 2. Create Your Apple Accounts
1. Open Safari (or any browser) and go to [https://appleid.apple.com](https://appleid.apple.com).
2. Click **Create Your Apple ID** and fill in the form. Write down the email and password you choose.
3. Check your email for Apple’s verification code and enter it.
4. After you have an Apple ID, go to [https://developer.apple.com/programs/](https://developer.apple.com/programs/).
5. Click **Enroll** → **Start Your Enrollment**.
6. Sign in with the Apple ID you just made.
7. Choose **Individual** (unless you are a company) and follow the steps.
8. Pay the $99 fee with your credit card. Apple might take a day to approve you; wait for their “Welcome to Apple Developer Program” email.

## 3. Set Up Your Mac From Scratch
1. Click the **Apple menu → System Settings → Software Update**. Install all updates so your Mac is fresh.
2. Open **App Store**, search for **Xcode**, click **Get**, then **Install**. The download is big (about 10 GB), so be patient.
3. When Xcode finishes downloading, open it once so it can install its extra tools.
4. Open **Terminal** (use Spotlight search and type “Terminal”).
5. Install the command-line tools by typing:
   ```bash
   xcode-select --install
   ```
   Click **Install** in the pop-up window.
6. Install **Homebrew** (a tool that helps you install other tools). Paste this command into Terminal and press Enter:
   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```
   Follow the instructions until it finishes.
7. Close and reopen Terminal so Homebrew works.
8. Install **Node.js 20 LTS** and **Watchman** (needed for React Native 0.81) by typing:
   ```bash
   brew install node@20 watchman
   ```
   > If you prefer `nvm`, run `nvm install 20 && nvm use 20` instead. React Native 0.81 ships with React 19,
   > which is incompatible with Node 18.
9. (Optional) Enable **Yarn** via Corepack if you prefer Yarn over npm:
   ```bash
   corepack enable
   corepack prepare yarn@stable --activate
   ```
   The repository does not ship with a Yarn lockfile, so `npm install` is perfectly acceptable.
10. Install **CocoaPods** (helps Xcode understand iOS libraries):
    ```bash
    brew install cocoapods
    ```
    `brew` handles the modern Ruby runtime that Cocoapods requires. Only fall back to `sudo gem install cocoapods`
    if Homebrew is unavailable.

## 4. Get the App Code
1. Open Terminal and go to your home folder:
   ```bash
   cd ~
   ```
2. Install **Git** (if not already installed):
   ```bash
   brew install git
   ```
3. Download the project from your company’s Git server. Replace the URL with the real one:
   ```bash
   git clone https://github.com/your-company/TunePlay2.git
   ```
4. Move into the project folder:
   ```bash
   cd TunePlay2
   ```
5. Install the JavaScript packages (the repository now pins exact React 19 versions, so `npm install` works without flags):
   ```bash
   npm install
   ```
   > `npm ci` is not available because the project intentionally omits a `package-lock.json`.
6. Generate the native iOS project and install pods in one step (this repository keeps the Xcode project out of Git to reduce churn):
   ```bash
   npm run ios:bootstrap
   ```
   The React Native CLI scaffolds `ios/` on first run and runs `pod install` automatically. If you need to re-run pods later, run:
   ```bash
   cd ios
   pod install
   cd ..
   ```

## 5. Prepare Certificates and Profiles
1. Go to [https://appstoreconnect.apple.com](https://appstoreconnect.apple.com) and sign in.
2. Click **Users and Access → Keys → App Store Connect API → Generate API Key** if you plan to use Expo EAS. Download the key file and keep it safe.
3. In **Certificates, Identifiers & Profiles**:
   - Click **Identifiers → + → App IDs**. Choose **App** and click **Continue**.
   - Fill in the app name (like “TunePlay”), bundle ID (for example `com.yourcompany.tuneplay`), and enable required capabilities (Microphone, Background Modes if needed).
   - Click **Continue → Register**.
4. Create a signing certificate:
   - Go to **Certificates → + → iOS Distribution (App Store and Ad Hoc)**.
   - Follow the prompts to create a Certificate Signing Request (CSR). Xcode can make the CSR for you: open **Keychain Access → Certificate Assistant → Request a Certificate From a Certificate Authority**.
   - Upload the CSR to Apple’s page and download the certificate. Double-click it to add to Keychain.
5. Create a **Provisioning Profile**:
   - Go to **Profiles → + → App Store**.
   - Choose the app ID you made, select the distribution certificate, name the profile, and download it.
   - Double-click the profile to install it in Xcode.

## 6. Set Up App Store Connect Listing
1. In App Store Connect, click **My Apps → + → New App**.
2. Fill in:
   - **Platform:** iOS
   - **Name:** TunePlay (or your app’s name)
   - **Primary Language:** English (or your language)
   - **Bundle ID:** choose the one you created
   - **SKU:** any unique string like `tuneplay001`
   - **User Access:** Full Access
3. Click **Create**.
4. In the new app page, fill out **App Information**, **Pricing and Availability**, and upload screenshots and descriptions later when you have them.

## 7. Build a Release Version With Xcode
1. In Terminal, make sure you’re in the project folder:
   ```bash
   cd ~/TunePlay2
   ```
2. Open the Xcode workspace generated by the bootstrap step:
   ```bash
   open ios/TunePlayZeroTouch.xcworkspace
   ```
3. In Xcode:
   - Select the project in the sidebar.
   - Under **General → Signing & Capabilities**, choose your team (the Apple ID you enrolled with).
   - Ensure the bundle identifier matches the one from Apple.
4. At the top, select **Any iOS Device (arm64)** as the run destination.
5. From the menu, click **Product → Archive**.
6. Wait for Xcode to finish building. When it completes, the **Organizer** window opens.

## 8. Upload the Build to App Store Connect
1. In the Organizer window, select the latest archive.
2. Click **Distribute App**.
3. Choose **App Store Connect** → **Upload**.
4. Leave the checkboxes (like bitcode) as default unless your team says otherwise.
5. Enter your App Store Connect credentials if asked.
6. Xcode will upload the build. Wait until it says **Upload Succeeded**.

## 9. Fill Out Store Details
1. Go back to App Store Connect and open your app.
2. In **App Store** tab, create a new version (like 1.0.0).
3. Fill in **What’s New**, **Description**, **Keywords**, **Support URL**, **Marketing URL**, **Screenshots**, and **App Previews**.
4. In **App Privacy**, complete the questionnaire.
5. In **Pricing and Availability**, choose your price tier.
6. In **TestFlight**, you can add internal testers if you want to test before release.

## 10. Submit for Review
1. In App Store Connect, open your app version page.
2. Under **Build**, click **Select a build before you submit your app** and choose the build you uploaded.
3. Make sure all required fields show green checkmarks.
4. Click **Submit for Review**.
5. Apple may take 1–3 days to review. Watch your email for approval or issues.

## 11. After Approval
- When Apple approves the app, choose **Release This Version** to make it live.
- Celebrate! You can now tell everyone the app is on the App Store.

## 12. Helpful Tips for the Future
- Keep your Apple Developer membership active every year.
- Every time you change the app, repeat the archive/upload steps for the new version number.
- Use `yarn test` or other project checks before archiving to avoid silly mistakes.
- Write down every password and keep it safe.

You did it! Even a 10-year-old can follow these steps with patience and an adult’s help when paying.
