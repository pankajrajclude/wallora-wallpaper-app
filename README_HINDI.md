# WALLORA – Wallpaper App Starter

यह एक cross-platform React Native / Expo starter project है। इसमें wallpaper grid, categories, search, favourites, preview, gallery download और AdMob banner integration का शुरुआती ढांचा है।

## पहले जरूरी बातें

- आपने जो Publisher ID और Google Ads customer ID दिए हैं, वे AdMob के App ID या Ad Unit ID नहीं हैं।
- विज्ञापन चलाने के लिए Google AdMob में app register करके **AdMob App ID** भी चाहिए। आपके Banner और Interstitial Ad Unit IDs जोड़ दिए गए हैं।
- `app.json` में `androidAppId` और `iosAppId` के placeholders को अपने असली AdMob App IDs से बदलें। अभी ये IDs नहीं मिली हैं।
- `App.js` में आपके दिए हुए Banner Ad Unit ID `ca-app-pub-1327116228460366/4572906928` और Interstitial Ad Unit ID `ca-app-pub-1327116228460366/5858068435` जोड़ दिए गए हैं। Interstitial हर चौथे preview बंद करने के बाद दिखाने के लिए सेट है।
- अभी development में Google के test banner ID का उपयोग होता है। अपने खुद के live ads पर test clicks कभी न करें।
- दिए गए Android package name `com.wallora.wallpapers` को Play Console में availability जाँचकर अंतिम करें। आपकी दी हुई Developer ID को package name नहीं माना गया है।

## चलाने के लिए

1. Node.js LTS और Android Studio इंस्टॉल करें।
2. इस folder में terminal खोलें।
3. `npm install` चलाएँ।
4. `npx expo prebuild` चलाएँ।
5. Android पर development build के लिए `npx expo run:android` चलाएँ।
6. Production builds के लिए EAS CLI सेटअप करें: `npm install -g eas-cli`, फिर `eas login` और `eas build:configure`।
7. `app.json` में `extra.eas.projectId` को EAS द्वारा बनाए गए project ID से बदलें।
8. Play Store के लिए `eas build --platform android --profile production` चलाएँ।
9. iOS build के लिए Apple Developer account, सही Bundle ID और EAS iOS build आवश्यक है।

## Wallpaper content / copyright

इस starter में demonstration के लिए remote image URLs हैं। किसी भी image को app में स्थायी रूप से distribute करने से पहले उसका licence और redistribution permission जाँचें। बेहतर है कि आप अपनी बनाई हुई या स्पष्ट रूप से licensed wallpapers की CDN/storage library इस्तेमाल करें। Broken या बदलते external image URLs पर निर्भर रहकर production release न करें।

## Production से पहले checklist

- [ ] App name, icon, splash screen और package/bundle ID अंतिम करें
- [ ] Licensed wallpaper catalogue और categories जोड़ें
- [ ] AdMob App IDs और ad unit IDs जोड़ें
- [ ] Ads consent / privacy messaging और applicable Google consent SDK setup करें
- [ ] Privacy Policy URL प्रकाशित करें
- [ ] Data Safety form, content rating और store listing पूरी करें
- [ ] Android 64-bit / target API requirements के अनुरूप build जाँचें
- [ ] Real devices पर download, permissions, network failure और ads test करें
- [ ] Apple App Store के लिए iOS permissions, privacy labels और review requirements जाँचें

## Privacy policy starter

`PRIVACY_POLICY_TEMPLATE.md` को अपने वास्तविक data practices के अनुसार पूरा करके सार्वजनिक URL पर प्रकाशित करें। इसे बिना समीक्षा किए जस का तस publish न करें।
