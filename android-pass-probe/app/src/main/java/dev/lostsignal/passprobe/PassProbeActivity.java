package dev.lostsignal.passprobe;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.content.pm.ApplicationInfo;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;

public final class PassProbeActivity extends Activity {
    private final Handler ui = new Handler(Looper.getMainLooper());
    private BillingClient billing;
    private Button check;
    private TextView catalog, restored;
    private int generation;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        int inset = Math.round(24 * getResources().getDisplayMetrics().density);
        content.setPadding(inset,inset,inset,inset);
        TextView header = new TextView(this);
        header.setTextSize(21);
        header.setText("Sezon 1 Pass · Play testi");
        content.addView(header);
        TextView note = new TextView(this);
        note.setText("Salt okunur prova. Satın alma açmaz, ücret çekmez ve oyun hakkı vermez.");
        content.addView(note);
        check = new Button(this);
        check.setText("Play ürününü ve mevcut kaydı kontrol et");
        content.addView(check);
        catalog = new TextView(this);
        catalog.setText("Katalog: henüz sorgulanmadı.");
        content.addView(catalog);
        restored = new TextView(this);
        restored.setText("Satın alma kaydı: henüz sorgulanmadı.");
        content.addView(restored);
        ScrollView scroll = new ScrollView(this);
        scroll.setFitsSystemWindows(true);
        scroll.addView(content);
        setContentView(scroll);
        boolean enabled = BuildConfig.STAGE_CONFIGURED && getPackageName().endsWith(".passstage")
            && (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        check.setEnabled(enabled);
        if (!enabled) catalog.setText("Play bağlantısı kapalı: ayrı test paket kimliği doğrulanmadı.");
        else check.setOnClickListener(v -> checkProvider());
    }

    private boolean current(int attempt) {
        return attempt == generation && !isFinishing() && !isDestroyed();
    }

    private void finishQuery(int attempt) {
        if (!current(attempt)) return;
        generation++;
        ui.removeCallbacksAndMessages(null);
        if (billing != null) {
            billing.endConnection();
            billing = null;
        }
        check.setEnabled(true);
    }

    private void checkProvider() {
        final int attempt = ++generation;
        check.setEnabled(false);
        catalog.setText("Katalog: Google Play bekleniyor…");
        restored.setText("Satın alma kaydı: bekleniyor…");
        ui.postDelayed(() -> {
            if (!current(attempt)) return;
            if (catalog.getText().toString().endsWith("bekleniyor…"))
                catalog.setText("Katalog: Google Play zamanında yanıt vermedi.");
            restored.setText("Satın alma kaydı: sorgu zamanında tamamlanmadı.");
            finishQuery(attempt);
        }, 15_000);
        billing = BillingClient.newBuilder(this)
            .setListener((result, purchases) -> { /* Never process payment callbacks in this probe. */ })
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();
        billing.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                runOnUiThread(() -> {
                    if (!current(attempt)) return;
                    if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        catalog.setText("Google Play bağlantısı kurulamadı (" + result.getResponseCode() + ").");
                        restored.setText("Satın alma kaydı sorgulanmadı.");
                        finishQuery(attempt);
                    } else queryProduct(attempt);
                });
            }
            @Override public void onBillingServiceDisconnected() {
                runOnUiThread(() -> {
                    if (!current(attempt)) return;
                    catalog.setText("Google Play bağlantısı kesildi. Tekrar deneyebilirsin.");
                    restored.setText("Satın alma kaydı doğrulanmadı.");
                    finishQuery(attempt);
                });
            }
        });
    }

    private void queryProduct(int attempt) {
        QueryProductDetailsParams.Product expected = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(PassReadout.PRODUCT).setProductType(BillingClient.ProductType.INAPP).build();
        billing.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(expected)).build(), (result, products) ->
            runOnUiThread(() -> {
                if (!current(attempt)) return;
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    catalog.setText("Katalog sorgusu başarısız (" + result.getResponseCode() + ").");
                } else {
                    LinkedHashSet<String> prices = new LinkedHashSet<>();
                    for (ProductDetails product : products.getProductDetailsList()) {
                        if (!PassReadout.PRODUCT.equals(product.getProductId())
                            || !BillingClient.ProductType.INAPP.equals(product.getProductType())) continue;
                        List<ProductDetails.OneTimePurchaseOfferDetails> offers =
                            product.getOneTimePurchaseOfferDetailsList();
                        if (offers == null) continue;
                        for (ProductDetails.OneTimePurchaseOfferDetails offer : offers) {
                            if (prices.size() >= 3) break;
                            if (offer.getFormattedPrice() != null && !offer.getFormattedPrice().isEmpty())
                                prices.add(offer.getFormattedPrice());
                        }
                    }
                    catalog.setText(prices.isEmpty()
                        ? "Katalog: Pass veya uygun teklif bulunamadı."
                        : "Katalog: Sezon 1 Pass • " + String.join(" / ",prices) + " (Play fiyatı)");
                }
                queryExisting(attempt);
            }));
    }

    private void queryExisting(int attempt) {
        billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP).build(), (result, purchases) ->
            runOnUiThread(() -> {
                if (!current(attempt)) return;
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    restored.setText("Satın alma kaydı sorgusu başarısız (" + result.getResponseCode() + ").");
                } else {
                    List<PassReadout.State> seen = new ArrayList<>();
                    for (Purchase purchase : purchases) {
                        if (!purchase.getProducts().contains(PassReadout.PRODUCT)) continue;
                        if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED)
                            seen.add(PassReadout.State.FOUND_UNVERIFIED);
                        else if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING)
                            seen.add(PassReadout.State.PENDING);
                        else seen.add(PassReadout.State.UNKNOWN);
                    }
                    switch (PassReadout.classify(seen)) {
                        case FOUND_UNVERIFIED: restored.setText("Pass kaydı bulundu. Sunucu doğrulaması olmadan erişim yok."); break;
                        case PENDING: restored.setText("Pass bekliyor. Erişim verilmedi."); break;
                        case UNKNOWN: restored.setText("Pass durumu tanınmadı. Erişim verilmedi."); break;
                        default: restored.setText("Mevcut Pass kaydı yok.");
                    }
                }
                finishQuery(attempt);
            }));
    }

    @Override protected void onDestroy() {
        generation++;
        ui.removeCallbacksAndMessages(null);
        if (billing != null) billing.endConnection();
        billing = null;
        super.onDestroy();
    }
}
