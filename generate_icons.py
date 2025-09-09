#!/usr/bin/env python3
"""
Simple emoji icon generator for the Zoo Explorer app
Creates PNG icons with emoji using PIL (Pillow)
"""

import os
from PIL import Image, ImageDraw, ImageFont
import sys

def create_emoji_icon(emoji, size, output_path, bg_color=(76, 175, 80)):
    """Create an icon with emoji on colored background"""
    # Create image with background
    img = Image.new('RGBA', (size, size), bg_color + (255,))
    draw = ImageDraw.Draw(img)
    
    # Try to use system font for emoji
    try:
        # macOS emoji font
        font_size = int(size * 0.6)
        font = ImageFont.truetype("/System/Library/Fonts/Apple Color Emoji.ttc", font_size)
    except:
        try:
            # Alternative for other systems
            font = ImageFont.truetype("NotoColorEmoji.ttf", int(size * 0.6))
        except:
            # Fallback to default
            font = ImageFont.load_default()
    
    # Calculate position to center emoji
    bbox = draw.textbbox((0, 0), emoji, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    
    x = (size - text_width) // 2
    y = (size - text_height) // 2
    
    # Draw emoji
    draw.text((x, y), emoji, font=font, fill=(255, 255, 255, 255))
    
    # Save
    img.save(output_path, 'PNG')
    print(f"Created {output_path}")

def main():
    # Zoo emoji - perfect for the app!
    zoo_emoji = "🦁"  # Lion emoji for zoo theme
    
    assets_dir = "assets"
    
    # Create different sizes
    icons = [
        (1024, "icon.png"),           # Main app icon
        (1024, "adaptive-icon.png"),  # Android adaptive icon
        (512, "splash-icon.png"),     # Splash screen icon
        (64, "favicon.png"),          # Web favicon
    ]
    
    for size, filename in icons:
        output_path = os.path.join(assets_dir, filename)
        create_emoji_icon(zoo_emoji, size, output_path)
    
    print("✅ All zoo emoji icons created!")

if __name__ == "__main__":
    main()
