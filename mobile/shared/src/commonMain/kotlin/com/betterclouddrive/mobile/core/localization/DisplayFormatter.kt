package com.betterclouddrive.mobile.core.localization

interface DisplayFormatter {
    fun date(value: String?, locale: MobileLocale): String
    fun number(value: Double, locale: MobileLocale, decimals: Int = 0): String
}

expect fun platformDisplayFormatter(): DisplayFormatter

fun displayFileSize(bytes: Long, locale: MobileLocale, formatter: DisplayFormatter = platformDisplayFormatter()): String {
    val units = listOf("B", "KiB", "MiB", "GiB", "TiB", "PiB", "EiB")
    var amount = bytes.coerceAtLeast(0).toDouble()
    var index = 0
    while (amount >= 1024 && index < units.lastIndex) { amount /= 1024; index++ }
    return "${formatter.number(amount, locale, if (index == 0) 0 else 1)} ${units[index]}"
}
