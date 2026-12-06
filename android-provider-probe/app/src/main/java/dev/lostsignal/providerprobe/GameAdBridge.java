package dev.lostsignal.providerprobe;

import android.app.Activity;
import android.content.Intent;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.Collections;

/** Debug demo only. No arbitrary method execution, remote frame, claim, or JS result. */
final class GameAdBridge {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    static void bind(Activity shell, WebView web, String entry) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        final long[] lastLaunch = {-5_000L};
        WebViewCompat.addWebMessageListener(web, "LostSignalRewardedProbe", Collections.singleton(ORIGIN),
            (view, message, sourceOrigin, isMainFrame, ignored) -> {
                if (!isMainFrame || !ORIGIN.equals(sourceOrigin.toString()) || !entry.equals(view.getUrl()) ||
                    !"open-demo".equals(message.getData()) || shell.isFinishing() || shell.isDestroyed()) return;
                long now = SystemClock.elapsedRealtime();
                if (now - lastLaunch[0] < 1500L) return;
                lastLaunch[0] = now;
                shell.startActivity(new Intent(shell, ProbeActivity.class));
            });
    }
    private GameAdBridge() {}
}
