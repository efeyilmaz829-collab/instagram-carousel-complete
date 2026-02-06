#!/usr/bin/env python3
"""
Script de génération de carrousels Instagram
Adapté pour l'environnement serveur Manus
"""
import sys
import json
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import textwrap

# Configuration
IMAGE_WIDTH = 1080
IMAGE_HEIGHT = 1350
BACKGROUND_COLOR = (20, 20, 30)  # Couleur de fond sombre
TEXT_COLOR = (255, 255, 255)  # Blanc
GOLD_COLOR = (212, 175, 55)  # Or #D4AF37
GRAY_COLOR = (200, 200, 200)  # Gris clair pour sous-titres
FOOTER_COLOR = (160, 160, 160)  # Gris pour footer
NUMBER_COLOR = (150, 150, 150)  # Gris pour numérotation

def wrap_text(text, font, max_width):
    """Découpe le texte en lignes pour qu'il tienne dans la largeur max"""
    words = text.split(' ')
    lines = []
    current_line = []
    
    for word in words:
        test_line = ' '.join(current_line + [word])
        bbox = font.getbbox(test_line)
        width = bbox[2] - bbox[0]
        
        if width <= max_width:
            current_line.append(word)
        else:
            if current_line:
                lines.append(' '.join(current_line))
            current_line = [word]
    
    if current_line:
        lines.append(' '.join(current_line))
    
    return lines

def highlight_keywords(draw, text, x, y, font, keywords, max_width):
    """Dessine le texte avec les mots-clés en OR"""
    words = text.split(' ')
    current_x = x
    current_y = y
    space_width = font.getbbox(' ')[2]
    
    for word in words:
        # Vérifier si le mot (sans ponctuation) est un mot-clé
        clean_word = word.strip('.,!?:;')
        is_keyword = clean_word.upper() in [k.upper() for k in keywords]
        
        # Choisir la couleur
        color = GOLD_COLOR if is_keyword else TEXT_COLOR
        
        # Calculer la largeur du mot
        word_bbox = font.getbbox(word)
        word_width = word_bbox[2] - word_bbox[0]
        
        # Retour à la ligne si nécessaire
        if current_x + word_width > x + max_width:
            current_x = x
            current_y += font.getbbox('A')[3] + 10
        
        # Dessiner le mot
        draw.text((current_x, current_y), word, font=font, fill=color)
        current_x += word_width + space_width
    
    return current_y + font.getbbox('A')[3]

def create_slide(slide_number, title, subtitle, keywords, branding, background_path=None):
    """Crée une slide du carrousel"""
    # Créer l'image
    if background_path and Path(background_path).exists():
        img = Image.open(background_path).resize((IMAGE_WIDTH, IMAGE_HEIGHT))
        # Assombrir l'image pour améliorer la lisibilité
        overlay = Image.new('RGBA', img.size, (0, 0, 0, 100))
        img = Image.alpha_composite(img.convert('RGBA'), overlay).convert('RGB')
    else:
        img = Image.new('RGB', (IMAGE_WIDTH, IMAGE_HEIGHT), BACKGROUND_COLOR)
    
    draw = ImageDraw.Draw(img)
    
    # Charger les polices (utiliser des polices système disponibles)
    try:
        title_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 70 if slide_number < 8 else 60)
        subtitle_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 40)
        footer_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 28)
        number_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 24)
    except:
        # Fallback sur police par défaut
        title_font = ImageFont.load_default()
        subtitle_font = ImageFont.load_default()
        footer_font = ImageFont.load_default()
        number_font = ImageFont.load_default()
    
    # Numérotation en haut à droite
    number_text = f"{slide_number}/8"
    draw.text((IMAGE_WIDTH - 100, 40), number_text, font=number_font, fill=NUMBER_COLOR)
    
    # Titre centré avec mots-clés en OR
    max_width = IMAGE_WIDTH - 100
    title_y = IMAGE_HEIGHT // 2 - 150
    
    # Découper le titre en lignes
    title_lines = wrap_text(title, title_font, max_width)
    
    # Calculer la hauteur totale du titre
    total_title_height = len(title_lines) * (title_font.getbbox('A')[3] + 15)
    title_y = IMAGE_HEIGHT // 2 - total_title_height // 2 - 100
    
    # Dessiner chaque ligne du titre
    for line in title_lines:
        # Centrer la ligne
        line_bbox = title_font.getbbox(line)
        line_width = line_bbox[2] - line_bbox[0]
        line_x = (IMAGE_WIDTH - line_width) // 2
        
        # Dessiner avec highlight des keywords
        highlight_keywords(draw, line, line_x, title_y, title_font, keywords, max_width)
        title_y += title_font.getbbox('A')[3] + 15
    
    # Sous-titre
    if subtitle:
        subtitle_lines = wrap_text(subtitle, subtitle_font, max_width)
        subtitle_y = title_y + 50
        
        for line in subtitle_lines:
            line_bbox = subtitle_font.getbbox(line)
            line_width = line_bbox[2] - line_bbox[0]
            line_x = (IMAGE_WIDTH - line_width) // 2
            draw.text((line_x, subtitle_y), line, font=subtitle_font, fill=GRAY_COLOR)
            subtitle_y += subtitle_font.getbbox('A')[3] + 10
    
    # Branding en bas au centre
    branding_bbox = footer_font.getbbox(branding)
    branding_width = branding_bbox[2] - branding_bbox[0]
    branding_x = (IMAGE_WIDTH - branding_width) // 2
    draw.text((branding_x, IMAGE_HEIGHT - 80), branding, font=footer_font, fill=FOOTER_COLOR)
    
    # Flèche dorée → (sauf pour slide 8)
    if slide_number < 8:
        arrow_y = IMAGE_HEIGHT - 150
        draw.text((IMAGE_WIDTH // 2 + 200, arrow_y), "→", font=title_font, fill=GOLD_COLOR)
    
    return img

def generate_carousel(data, output_dir):
    """
    Génère un carrousel complet
    
    Args:
        data: dict contenant:
            - slides: liste de 8 dicts avec {title, subtitle}
            - keywords: liste de mots-clés à mettre en OR
            - branding: texte du branding (ex: @ahmed.businessbooster)
            - background_path: chemin vers l'image de fond (optionnel)
        output_dir: répertoire de sortie pour les images
    
    Returns:
        Liste des chemins des images générées
    """
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    
    slides_data = data.get('slides', [])
    keywords = data.get('keywords', [])
    branding = data.get('branding', '@ahmed.businessbooster')
    background_path = data.get('background_path')
    
    if len(slides_data) != 8:
        raise ValueError("Le carrousel doit contenir exactement 8 slides")
    
    generated_files = []
    
    for i, slide_data in enumerate(slides_data, 1):
        title = slide_data.get('title', '')
        subtitle = slide_data.get('subtitle', '')
        
        img = create_slide(i, title, subtitle, keywords, branding, background_path)
        
        output_file = output_path / f"slide_{i}.png"
        img.save(output_file, 'PNG', quality=95)
        generated_files.append(str(output_file))
        
        print(f"✓ Slide {i}/8 générée: {output_file}", file=sys.stderr)
    
    return generated_files

if __name__ == "__main__":
    # Lire les données depuis stdin
    if len(sys.argv) > 1:
        # Mode fichier
        with open(sys.argv[1], 'r', encoding='utf-8') as f:
            data = json.load(f)
        output_dir = sys.argv[2] if len(sys.argv) > 2 else "./output"
    else:
        # Mode stdin
        data = json.load(sys.stdin)
        output_dir = data.get('output_dir', './output')
    
    try:
        files = generate_carousel(data, output_dir)
        # Retourner les chemins en JSON sur stdout
        print(json.dumps({"success": True, "files": files}))
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)
