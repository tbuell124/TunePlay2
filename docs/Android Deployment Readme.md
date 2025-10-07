# Android Deployment Readme

## 1. Before We Start
- **You can use Windows or macOS.** Both work for Android builds.
- **Make sure you have internet** to download tools.
- **Have a Google Play Console account.** It costs $25 (one-time). A trusted adult must help with the payment.

## 2. Create Your Google Accounts
1. Go to [https://accounts.google.com/signup](https://accounts.google.com/signup).
2. Create a Google account if you do not already have one. Write down the email and password.
3. After signing in, visit [https://play.google.com/console](https://play.google.com/console).
4. Click **Go to Play Console** and follow the steps to pay $25 to register as a developer.
5. Read and accept all agreements. Now you can publish apps on Google Play.

## 3. Set Up a Fresh Windows 11 Computer
1. Open **Settings → Windows Update** and install all updates. Restart if needed.
2. Open **Microsoft Store**, search for **Windows Terminal**, and install it (if not already installed).
3. Download **Git for Windows** from [https://git-scm.com/download/win](https://git-scm.com/download/win) and run the installer. Accept the defaults.
4. Download **Node.js 18 LTS** from [https://nodejs.org/en](https://nodejs.org/en) and install it (check “Automatically install the necessary tools” if offered).
5. Download **Java Development Kit (JDK) 17**:
   - Go to [https://adoptium.net](https://adoptium.net).
   - Choose **Temurin 17** and click **Download** for Windows x64.
   - Run the installer and accept the defaults.
6. Install **Android Studio**:
   - Visit [https://developer.android.com/studio](https://developer.android.com/studio).
   - Download the installer and run it.
   - Accept the standard setup and choose **Standard** when it asks about installation type.
   - When Android Studio launches, let it download the Android SDK components.
7. Install **Yarn** for package management. Open **Windows Terminal → Command Prompt** and run:
   ```bash
   npm install --global yarn
   ```
8. Set the environment variables so Gradle knows where Java lives:
   - Press **Start**, type “Environment Variables”, and open **Edit the system environment variables**.
   - Click **Environment Variables…**.
   - Under **System variables**, click **New…** and add:
     - Name: `JAVA_HOME`
     - Value: `C:\Program Files\Eclipse Adoptium\jdk-17\` (adjust if your path is different).
   - Find the **Path** variable, click **Edit**, then **New**, and add `%JAVA_HOME%\bin`.
   - Click **OK** on all windows.
9. Close and reopen Windows Terminal so the new settings load.

## 4. Set Up a Fresh macOS Computer (if you use Mac)
1. Install system updates with **Apple menu → System Settings → Software Update**.
2. Install **Homebrew** by running in Terminal:
   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```
3. Install Node.js and Watchman:
   ```bash
   brew install node@18 watchman
   ```
4. Install OpenJDK 17:
   ```bash
   brew install openjdk@17
   ```
5. Add Java to your path (Terminal command):
   ```bash
   echo 'export PATH="/opt/homebrew/opt/openjdk@17/bin:$PATH"' >> ~/.zshrc
   echo 'export JAVA_HOME="/opt/homebrew/opt/openjdk@17"' >> ~/.zshrc
   source ~/.zshrc
   ```
6. Install Yarn:
   ```bash
   npm install --global yarn
   ```
7. Download and install **Android Studio** from [https://developer.android.com/studio](https://developer.android.com/studio). Open it once so it can install the Android SDK.

## 5. Get the App Code
1. Open Terminal (macOS) or Windows Terminal (Windows).
2. Go to the folder where you want to store the project, for example your home folder:
   ```bash
   cd ~
   ```
3. Clone the Git repository (replace with the real URL):
   ```bash
   git clone https://github.com/your-company/TunePlay2.git
   ```
4. Go into the project folder:
   ```bash
   cd TunePlay2
   ```
5. Install JavaScript dependencies:
   ```bash
   yarn install
   ```
6. If you are on macOS and have not already installed the Android SDK tools, open Android Studio → **More Actions → SDK Manager**, and ensure **Android SDK Platform 34**, **Android SDK Build-Tools 34**, and **Android SDK Command-line Tools** are installed.

## 6. Create the Google Play Store Listing
1. In [Google Play Console](https://play.google.com/console), click **All Apps → Create app**.
2. Fill in:
   - **App name**: TunePlay (or your app’s name)
   - **Default language**: English (or your choice)
   - **App or game**: App
   - **Free or paid**: Choose Free unless you charge money
   - Check the policy boxes and click **Create app**.
3. Complete the required tasks in the **Dashboard**:
   - **Set up your store listing**: add description, screenshots, icon, category, and contact info.
   - **App content**: fill in the Data safety form, privacy policy URL, and other declarations.
   - **Pricing**: confirm the app is free or set a price.

## 7. Prepare Android Signing Keys
1. Android apps must be signed. Expo EAS can manage this for you or you can create your own.
2. The easiest way is to let Google handle the signing keys:
   - In Play Console, open your app → **Setup → App integrity**.
   - Follow the steps to **Turn on Play App Signing** (if not already enabled). Google will keep your release key safe.
3. If you need to create a local keystore manually, run:
   ```bash
   keytool -genkey -v -keystore tuneplay-release-key.keystore -alias tuneplay -keyalg RSA -keysize 2048 -validity 10000
   ```
   - When it asks for passwords, write them down in a safe place.
   - Store the file somewhere secure and do not share it publicly.

## 8. Configure Environment Files (if needed)
- If your app uses environment variables or secrets, create a `.env` file following your team’s documentation. Do not commit secrets to Git.
- Make sure any required API keys are set before building.

## 9. Build a Release APK or AAB With EAS
1. Log in to Expo from the terminal:
   ```bash
   npx expo login
   ```
   Enter your Expo username and password.
2. Make sure the Expo CLI is installed:
   ```bash
   npm install --global eas-cli
   ```
3. Configure EAS if this is your first time:
   ```bash
   eas login
   eas whoami
   ```
4. Inside the project folder, run the Android store build defined in `eas.json`:
   ```bash
   eas build --platform android --profile android
   ```
5. EAS will ask whether to use your own keystore or let Expo handle it. Choose the option that matches your team’s plan.
6. Wait for the build to finish. You can watch progress in the terminal or visit [https://expo.dev/accounts](https://expo.dev/accounts) and open your project.
7. When the build completes, download the **.aab** (Android App Bundle) file. This is the file you will upload to Google Play.

### Optional: Local Gradle Build
If you must build locally instead of using EAS:
1. Open Android Studio and choose **Open an Existing Project**.
2. Select the `android` folder inside `TunePlay2`.
3. Let Android Studio sync Gradle (this can take a few minutes).
4. In the toolbar, choose **Build → Generate Signed Bundle / APK**.
5. Select **Android App Bundle**, click **Next**.
6. Pick your keystore file (or create a new one), enter the passwords, and click **Next**.
7. Choose the **release** build variant and click **Finish**.
8. The `.aab` file will appear in `android/app/build/outputs/bundle/release/`.

## 10. Upload to Google Play
1. In Play Console, open your app and go to **Release → Production → Create new release**.
2. If you use Play App Signing, click **Continue** when asked.
3. Upload the `.aab` file you downloaded from EAS or built locally.
4. Fill in the release notes (for example, “First release of TunePlay.”).
5. Click **Save**.
6. Complete any remaining checks in the left sidebar (store listing, content rating, etc.).

## 11. Submit for Review
1. When everything shows green checkmarks, click **Review release**.
2. Fix any warnings that appear.
3. Click **Start rollout to Production** → **Rollout**.
4. Google will review your app. This usually takes a few hours to a couple of days. Watch your email for status updates.

## 12. After Approval
- Once Google approves the release, your app will start appearing on the Play Store within a few hours.
- Share the link to celebrate!

## 13. Keep Things Organized
- Store signing keys and passwords in a secure password manager.
- Use `yarn test` or your project’s check commands before every release.
- Increment the version code and version name in `android/app/build.gradle` (or via Expo config) before each new release.
- Write down what you changed so release notes are easy next time.

Nice work! With patience (and help for payments), even a 10-year-old can publish the Android version.
