package com.betterclouddrive.mobile.core.localization

import platform.Foundation.NSDateFormatter
import platform.Foundation.NSDateFormatterMediumStyle
import platform.Foundation.NSDateFormatterShortStyle
import platform.Foundation.NSISO8601DateFormatter
import platform.Foundation.NSISO8601DateFormatWithInternetDateTime
import platform.Foundation.NSISO8601DateFormatWithFractionalSeconds
import platform.Foundation.NSLocale
import platform.Foundation.NSNumber
import platform.Foundation.NSNumberFormatter
import platform.Foundation.NSNumberFormatterDecimalStyle

actual fun platformDisplayFormatter(): DisplayFormatter = object : DisplayFormatter {
    override fun date(value: String?, locale: MobileLocale): String {
        if (value.isNullOrBlank()) return "—"
        val normalized = value.replace(' ', 'T')
        val localPattern = Regex("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?")
        val offsetPattern = Regex("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:Z|[+-]\\d{2}:\\d{2})")
        val date = when {
            offsetPattern.matches(normalized) -> NSISO8601DateFormatter().run {
                dateFromString(normalized) ?: run {
                    formatOptions = NSISO8601DateFormatWithInternetDateTime or NSISO8601DateFormatWithFractionalSeconds
                    dateFromString(normalized)
                }
            }
            localPattern.matches(normalized) -> NSDateFormatter().apply {
                this.locale = NSLocale("en_US_POSIX")
                dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
                lenient = false
            }.dateFromString(normalized.substringBefore('.'))
            else -> null
        } ?: return "—"
        return NSDateFormatter().apply {
            this.locale = NSLocale(locale.languageTag)
            dateStyle = NSDateFormatterMediumStyle
            timeStyle = NSDateFormatterShortStyle
        }.stringFromDate(date)
    }
    override fun number(value: Double, locale: MobileLocale, decimals: Int): String = NSNumberFormatter().apply {
        this.locale = NSLocale(locale.languageTag)
        numberStyle = NSNumberFormatterDecimalStyle
        maximumFractionDigits = decimals.toULong()
    }.stringFromNumber(NSNumber(value)) ?: "—"
}
