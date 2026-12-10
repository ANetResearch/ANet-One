package chat.anet.one.mobile.remote

import android.net.Uri
import chat.anet.one.mobile.BuildConfig

private const val ANET_ONE_REMOTE_SCHEME = "anet-one"
private const val ANET_ONE_REMOTE_HOST = "remote"

/**
 * 远程控制页面地址的准入规则。
 *
 * 所有构建只接受 https 且主机与 Gradle 属性 remoteControlDefaultUrl
 * （BuildConfig.REMOTE_CONTROL_DEFAULT_URL）主机相同的地址；该属性为空时不接受任何地址，
 * anet-one://remote 链接也无法展开。debug 包另外接受本机与局域网的开发地址。
 */
object RemoteControlUrlPolicy {
    private val configuredBaseUri: Uri? by lazy {
        parseConfiguredBaseUri(BuildConfig.REMOTE_CONTROL_DEFAULT_URL)
    }

    fun resolve(raw: String?): String? {
        val trimmed = raw?.trim().orEmpty()
        if (trimmed.isEmpty()) {
            return null
        }

        val uri = runCatching { Uri.parse(trimmed) }.getOrNull() ?: return null
        return resolve(uri)
    }

    fun resolve(uri: Uri?): String? {
        if (uri == null) {
            return null
        }

        if (uri.scheme == ANET_ONE_REMOTE_SCHEME && uri.host == ANET_ONE_REMOTE_HOST) {
            return buildDefaultRemoteUrl(uri)
        }

        if (isAllowedRemoteUrl(uri)) {
            return uri.toString()
        }

        return null
    }

    fun isAllowedRemoteUrl(raw: String?): Boolean {
        val uri = runCatching { Uri.parse(raw?.trim().orEmpty()) }.getOrNull() ?: return false
        return isAllowedRemoteUrl(uri)
    }

    private fun parseConfiguredBaseUri(raw: String): Uri? {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) {
            return null
        }
        val uri = runCatching { Uri.parse(trimmed) }.getOrNull() ?: return null
        if (uri.scheme?.lowercase() != "https" || uri.host.isNullOrEmpty()) {
            return null
        }
        return uri
    }

    /** anet-one://remote?... 展开为已配置的手机网页地址；未配置时返回 null。 */
    private fun buildDefaultRemoteUrl(uri: Uri): String? {
        val base = configuredBaseUri?.buildUpon() ?: return null
        uri.encodedQuery?.let { base.encodedQuery(it) }
        uri.encodedFragment?.let { base.encodedFragment(it) }
        return base.build().toString()
    }

    private fun isAllowedRemoteUrl(uri: Uri): Boolean {
        val scheme = uri.scheme?.lowercase()
        val host = uri.host?.lowercase().orEmpty()
        val configuredHost = configuredBaseUri?.host?.lowercase()

        if (scheme == "https" && configuredHost != null && host == configuredHost) {
            return true
        }

        if (!BuildConfig.DEBUG) {
            return false
        }

        // 开发机真机调试时二维码会指向本机或局域网 Vite 地址。
        // 只有 debug 包放开本机和局域网的 http/https 地址，避免远控壳变成任意浏览器。
        if (!uri.path.orEmpty().startsWith("/remote")) {
            return false
        }
        return (scheme == "http" || scheme == "https") && isDebugHost(host)
    }

    private fun isDebugHost(host: String): Boolean {
        if (host == "localhost" || host == "127.0.0.1" || host == "10.0.2.2") {
            return true
        }
        if (host.endsWith(".local")) {
            return true
        }
        if (host.startsWith("192.168.") || host.startsWith("10.")) {
            return true
        }
        return Regex("^172\\.(1[6-9]|2\\d|3[0-1])\\.").containsMatchIn(host)
    }
}
