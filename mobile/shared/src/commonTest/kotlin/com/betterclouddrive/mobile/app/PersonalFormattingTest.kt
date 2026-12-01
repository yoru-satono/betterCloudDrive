package com.betterclouddrive.mobile.app

import kotlin.test.Test
import kotlin.test.assertEquals

class PersonalFormattingTest {
    @Test
    fun fileSizeFormattingHandlesLegacyBoundaries() {
        assertEquals("0 B", formatFileSize(-1))
        assertEquals("0 B", formatFileSize(0))
        assertEquals("1 B", formatFileSize(1))
        assertEquals("1,023 B", formatFileSize(1023))
        assertEquals("1 KiB", formatFileSize(1024))
        assertEquals("1,024 KiB", formatFileSize(1_048_575))
        assertEquals("1 MiB", formatFileSize(1_048_576))
        assertEquals("1 GiB", formatFileSize(1_073_741_824))
    }

    @Test
    fun datesUseLocalizedDisplayAndInvalidValuesHaveANeutralFallback() {
        kotlin.test.assertTrue(formatDate("2024-01-02T03:04:05").contains("2024"))
        kotlin.test.assertTrue(formatDate("2024-01-02T03:04:05Z").contains("2024"))
        assertEquals("—", formatDate(""))
        assertEquals("—", formatDate("bad date"))
        assertEquals("—", formatDate(null))
    }
}
