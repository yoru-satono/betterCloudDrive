package com.betterclouddrive.mobile.core.localization

import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class DisplayFormatterTest {
    private val formatter = AndroidDisplayFormatter(ZoneId.of("Asia/Shanghai"))
    @Test fun explicitOffsetsAndLocalWallTimesHaveDistinctSemantics() {
        val english = MobileLocale.ENGLISH_US
        assertEquals(formatter.date("2024-01-02T08:00:00", english), formatter.date("2024-01-02T00:00:00Z", english))
        assertEquals(formatter.date("2024-01-02T08:00:00", english), formatter.date("2024-01-02T09:00:00+09:00", english))
        assertNotEquals(formatter.date("2024-01-02T00:00:00", english), formatter.date("2024-01-02T00:00:00Z", english))
    }
    @Test fun invalidDatesUsePlaceholderAndDisplayTracksApplicationLocale() {
        for (value in listOf(null, "", "bad date", "2024-02-31T00:00:00")) assertEquals("—", formatter.date(value, MobileLocale.ENGLISH_US))
        val value = "2024-01-02T08:00:00"
        assertNotEquals(formatter.date(value, MobileLocale.ENGLISH_US), formatter.date(value, MobileLocale.SIMPLIFIED_CHINESE_CN))
        assertTrue(formatter.number(12345.5, MobileLocale.ENGLISH_US, 1).contains("12,345.5"))
    }
}
