plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
}

// 远程控制手机网页地址（对应产品配置 remoteWebUrl），由 Gradle 属性 remoteControlDefaultUrl 提供，缺省为空。
// 为空时发布包不接受任何远程地址；设置后只接受 https 且主机与该地址相同的链接。
// 例：./gradlew assembleRelease -PremoteControlDefaultUrl=https://remote.example.com/remote
val remoteControlDefaultUrl: String =
    providers.gradleProperty("remoteControlDefaultUrl").orNull?.trim().orEmpty()
val remoteControlDefaultUri: java.net.URI? =
    remoteControlDefaultUrl.takeIf { it.isNotEmpty() }?.let { raw ->
        val uri = runCatching { java.net.URI(raw) }.getOrNull()
        require(uri != null && uri.scheme == "https" && !uri.host.isNullOrEmpty()) {
            "remoteControlDefaultUrl must be an absolute https URL"
        }
        uri
    }
// App Link 过滤器只能在清单中静态声明；未配置时使用保留域名 .invalid（RFC 2606），不会匹配任何真实链接。
val remoteControlLinkHost: String = remoteControlDefaultUri?.host?.lowercase() ?: "remote-control.invalid"
val remoteControlLinkPathPrefix: String =
    remoteControlDefaultUri?.path?.takeIf { it.isNotEmpty() } ?: "/"

android {
    namespace = "chat.anet.one.mobile"
    buildToolsVersion = "36.1.0"
    compileSdk {
        version = release(36) {
            minorApiLevel = 1
        }
    }

    defaultConfig {
        applicationId = "chat.anet.one.mobile"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        manifestPlaceholders["usesCleartextTraffic"] = "false"
        manifestPlaceholders["remoteControlLinkHost"] = remoteControlLinkHost
        manifestPlaceholders["remoteControlLinkPathPrefix"] = remoteControlLinkPathPrefix
        // 已校验为合法 URI，不含引号与反斜杠，可直接写入 Java 字符串字面量。
        buildConfigField("String", "REMOTE_CONTROL_DEFAULT_URL", "\"$remoteControlDefaultUrl\"")
    }

    buildTypes {
        debug {
            manifestPlaceholders["usesCleartextTraffic"] = "true"
        }
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.camera.camera2)
    implementation(libs.androidx.camera.lifecycle)
    implementation(libs.androidx.camera.view)
    implementation(libs.mlkit.barcode.scanning)
    testImplementation(libs.junit)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(libs.androidx.junit)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
    debugImplementation(libs.androidx.compose.ui.tooling)
}
