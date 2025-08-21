# NFC Location-Based Clock-In Setup Guide

## Overview
This app now supports NFC-based location check-ins at specific locations:
- 🐧 **Penguin Plaza**
- 🐘 **Elephant Overlook**

## NFC Tag Setup

### Option 1: NDEF Message Tags (Recommended)
Program your NFC tags with NDEF text records containing the location keys:

1. **Penguin Plaza Tag**: Write text `penguin_plaza`
2. **Elephant Overlook Tag**: Write text `elephant_overlook`

### Option 2: Tag ID Mapping (Fallback)
If NDEF messages aren't available, the app maps tag IDs:

- Tags containing "AA" or "11" → Penguin Plaza
- Tags containing "BB" or "22" → Elephant Overlook

## How to Use

1. **Open the App**: Launch ClockedInV2 on your mobile device
2. **NFC Scanner**: The home screen shows an NFC scanner section
3. **Scan Tag**: Tap "Scan NFC Tag" and hold your phone near the NFC tag
4. **Location Detected**: App will show which location was detected
5. **Clock In/Out**: Use the location-specific buttons to clock in or out

## Features

### Real-Time Dashboard Updates
- Web dashboard at `http://localhost:8081` shows live active users
- Location information displays alongside user data
- No refresh needed - updates instantly via Convex

### Location Tracking
- All clock events include location and NFC tag data
- Dashboard shows which location each user is active at
- History includes location information for tracking

### Fallback Support
- Regular clock in/out buttons still work without NFC
- NFC not supported? App gracefully falls back to manual buttons
- NFC disabled? App provides enable option

## Technical Details

### Database Schema
```typescript
clockEvents: {
  userId: string,
  type: "in" | "out",
  timestamp: number,
  location?: string,    // Location name
  nfcTag?: string,     // NFC tag identifier
}
```

### Location Mapping
```typescript
const LOCATION_TAGS = {
  penguin_plaza: "Penguin Plaza",
  elephant_overlook: "Elephant Overlook",
} as const;
```

## Troubleshooting

### NFC Not Working?
1. Check if device supports NFC in device settings
2. Enable NFC in Android/iOS settings
3. Ensure app has NFC permissions
4. Try holding phone closer to tag (within 1-2cm)

### Tag Not Recognized?
1. Verify NDEF message contains correct location key
2. Check tag ID for fallback mapping patterns
3. Contact administrator to register new tag

### App Permissions
- **Android**: NFC permission automatically requested
- **iOS**: NFC usage description shown when first accessed

## Development

### Adding New Locations
1. Update `LOCATION_TAGS` in `nfc-scanner.tsx`
2. Add new location keys to `parseLocationFromTag` function
3. Update UI to show new locations in available list
4. Test with appropriately programmed NFC tags

### Testing
```bash
# Test location-based clock in via CLI
npx convex run clock:clockIn '{"userId": "test-user", "location": "Penguin Plaza", "nfcTag": "penguin_plaza"}'

# Check active users with locations
npx convex run clock:getAllActiveUsers '{}'
```

## Security Notes

- NFC tags should be secured/tampered-resistant for production
- Consider tag encryption for sensitive environments
- Location data is stored in Convex database - ensure proper access controls
- Tag IDs are logged for audit purposes
