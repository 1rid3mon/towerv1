package dev.lostsignal.providerprobe;

import android.app.Activity;
import android.os.Bundle;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

public final class ProbeActivity extends Activity {
    // Google's sample only. No configuration path for a monetized ad placement.
    private static final String DEMO_REWARD = "ca-app-pub-3940256099942544/5224354917";
    private TextView adStatus;
    private Button adButton;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout content = new LinearLayout(this);
        int inset = Math.round(24 * getResources().getDisplayMetrics().density);
        content.setPadding(inset, inset, inset, inset);
        content.setOrientation(LinearLayout.VERTICAL);
        TextView intro = new TextView(this);
        intro.setText("Bu ayrı Android uygulaması Google demo reklamını doğrulamak için kullanılır. Oyuna erişmez ve ödül yazmaz. Düğmeye basarsan demo isteği Google’a gider.");
        intro.setTextSize(17);
        content.addView(intro);
        adButton = new Button(this);
        adButton.setText("Google demo reklamını dene");
        adStatus = new TextView(this);
        adStatus.setText("Reklam: istek gönderilmedi.");
        content.addView(adButton);
        content.addView(adStatus);
        ScrollView root = new ScrollView(this);
        root.addView(content);
        root.setFitsSystemWindows(true);
        setContentView(root);
        adButton.setOnClickListener(v -> showDemo());
    }

    private boolean usable() { return !isFinishing() && !isDestroyed(); }

    private void adNote(String text, boolean retry) {
        if (!usable()) return;
        adStatus.setText(text);
        adButton.setEnabled(retry);
    }

    private void showDemo() {
        adNote("Demo reklam yükleniyor…", false);
        MobileAds.initialize(this, status -> runOnUiThread(() -> {
            if (!usable()) return;
            RewardedAd.load(this, DEMO_REWARD, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    adNote("Demo reklam yüklenemedi (" + error.getCode() + ").", true);
                }
                @Override public void onAdLoaded(RewardedAd ad) {
                    if (!usable()) return;
                    final boolean[] earned = {false};
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override public void onAdDismissedFullScreenContent() {
                            adNote(earned[0] ? "Demo tamamlandı. Oyuna ödül yazılmadı."
                                : "Demo ödül sinyali olmadan kapatıldı.", true);
                        }
                        @Override public void onAdFailedToShowFullScreenContent(AdError error) {
                            adNote("Demo gösterilemedi (" + error.getCode() + ").", true);
                        }
                    });
                    ad.show(ProbeActivity.this, reward -> {
                        earned[0] = true;
                        if (usable()) adStatus.setText("Demo tamamlandı. Oyuna ödül yazılmadı.");
                    });
                }
            });
        }));
    }

}
