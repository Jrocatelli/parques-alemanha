package br.alemanparks.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.*;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/** Abre o AlemanParks em tela cheia. O conteúdo vem do GitHub Pages; sem internet usa a cópia salva ou a que vem no APK. */
public class MainActivity extends Activity {
  static final String HOST = "jrocatelli.github.io";
  static final String URL = "https://" + HOST + "/parques-alemanha/";
  private WebView web;
  private boolean copia;

  @Override protected void onCreate(Bundle b) { super.onCreate(b); abrir(); }

  private void abrir() {
    copia = false;
    web = new WebView(this);
    web.setBackgroundColor(0xff15181a);
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.setWebChromeClient(new WebChromeClient());
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (HOST.equals(u.getHost()) && "https".equals(u.getScheme())) return false;
        if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
      }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) usarCopia(v); }
      @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) { if (r.isForMainFrame()) usarCopia(v); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        if (v == web) { ((ViewGroup) v.getParent()).removeView(v); v.destroy(); abrir(); }
        return true;
      }
    });
    // target="_blank" abre no navegador do celular
    s.setSupportMultipleWindows(false);
    setContentView(web);
    web.loadUrl(URL);
  }

  private void usarCopia(WebView v) {
    if (copia) return;
    copia = true;
    try (InputStream in = getAssets().open("index.html")) {
      ByteArrayOutputStream o = new ByteArrayOutputStream();
      byte[] b = new byte[65536];
      for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
      // mesmo endereço de origem: os dados salvos continuam os mesmos
      v.loadDataWithBaseURL(URL, o.toString("UTF-8"), "text/html", "utf-8", URL);
    } catch (Exception e) { }
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.__back&&window.__back())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
  }
  @Override protected void onPause() { super.onPause(); web.onPause(); CookieManager.getInstance().flush(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
}
