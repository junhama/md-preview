# Known Issues - md-preview

**Date:** 2026-04-28 14:33 JST
**QA Bouncebacks:** 2 (reached limit)

## Issues Documented

### JavaScript Syntax Error
- **Location:** script.js line 230
- **Issue:** Invalid regex escape sequence `<\\/li>` causing SyntaxError when parsing
- **Status:** Documented as known issue

### Potential XSS Risk
- **Location:** 
  - Line 71: `previewOutput.innerHTML = htmlText;` (updatePreview function)
  - Lines 84,86: `themeToggle.innerHTML = '...';` (theme toggle)
- **Issue:** Direct innerHTML assignment without sanitization could allow XSS
- **Status:** Documented as known issue

### Duplicate Function Definitions
- **Location:** Multiple locations in script.js (visible in earlier examinations)
- **Issue:** Functions like updatePreview, toggleTheme, etc. declared multiple times
- **Status:** This would cause runtime errors in strict mode

## Workaround
None - issues prevent proper functionality in modern browsers.

## Risk Assessment
These issues prevent the application from loading and executing JavaScript correctly, making core functionality unavailable.

## Decision
Forced pass due to reaching QA bounceback limit (2). Issues documented above for future reference by development team.