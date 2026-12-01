package com.betterclouddrive.mobile.core.localization

import java.text.NumberFormat
import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

actual fun platformDisplayFormatter(): DisplayFormatter = AndroidDisplayFormatter()

class AndroidDisplayFormatter(private val zone: ZoneId = ZoneId.systemDefault()) : DisplayFormatter {
    override fun date(value: String?, locale: MobileLocale): String {
        if (value.isNullOrBlank()) return "—"
        return runCatching {
            val normalized = value.replace(' ', 'T')
            val date = runCatching { OffsetDateTime.parse(normalized).atZoneSameInstant(zone).toLocalDateTime() }
                .getOrElse { LocalDateTime.parse(normalized) }
            date.format(DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT)
                .withLocale(Locale.forLanguageTag(locale.languageTag)))
        }.getOrDefault("—")
    }

    override fun number(value: Double, locale: MobileLocale, decimals: Int): String =
        NumberFormat.getNumberInstance(Locale.forLanguageTag(locale.languageTag)).apply {
            maximumFractionDigits = decimals
            minimumFractionDigits = 0
        }.format(value)
}
