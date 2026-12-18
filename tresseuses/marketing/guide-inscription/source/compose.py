# Ajoute le bandeau vert (numéro + consigne) au-dessus de chaque capture du nouveau design.
# Usage : python3 compose.py <dossier des captures raw-N.png>   -> écrit ../inscription-N.jpg
import re, sys, os
from PIL import Image, ImageDraw, ImageFont
SRC = sys.argv[1]
EN = len(sys.argv) > 2 and sys.argv[2] == "en"
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + ("/en" if EN else "")
os.makedirs(OUT, exist_ok=True)
FB = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
FR = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Regular.ttf"
VERT, OR = (15, 90, 58), (232, 163, 23)
ETAPES = [
 ("1", "Ouvre tresseuses237.com et appuie sur « Je suis tresseuse »", "Le bouton clair en haut de la page (ou dans le menu en bas). PAS « Je cherche » : c'est pour les clientes."),
 ("2", "Mets ton numéro WhatsApp (ou ton e-mail) et un mot de passe, COCHE LA CASE, puis « Créer mon compte »", "Pas d'e-mail ? Ton numéro suffit. Mot de passe : 8 caractères minimum, avec des lettres et des chiffres."),
 ("3", "Inscrite avec un e-mail ? Ouvre ta boîte e-mail et appuie sur le lien de confirmation", "Inscrite avec ton numéro ? Rien à attendre : passe directement à l'étape 5."),
 ("4", "Pour revenir plus tard : « Je suis tresseuse », puis « J'ai déjà un compte : me connecter »", "Mets ton numéro (ou ton e-mail) et ton mot de passe, puis appuie sur « Me connecter »."),
 ("5", "Remplis ton nom, ta ville, ton quartier et ton numéro WhatsApp", "Le numéro : 9 chiffres, sans le +237."),
 ("6", "Appuie sur « Ajouter des photos » et choisis des photos de TES coiffures", "Jusqu'à 12 photos. Des photos nettes donnent confiance aux clientes."),
 ("7", "Coche les styles que tu fais", "Tu peux mettre ton prix à côté (facultatif)."),
 ("8", "Tout en bas, appuie sur « Publier mon profil »", ""),
 ("9", "C'est fini ! Ton profil est en ligne", "Les clientes peuvent maintenant te trouver et t'écrire sur WhatsApp."),
]
ETAPES_EN = [
 ("1", "Open tresseuses237.com and tap “I'm a braider”", "The light button at the top of the page (or in the menu at the bottom). NOT “I'm looking”: that one is for clients."),
 ("2", "Enter your WhatsApp number (or your email) and a password, TICK THE BOX, then “Create my account”", "No email? Your number is enough. Password: at least 8 characters, with letters and numbers."),
 ("3", "Signed up with an email? Open your inbox and tap the confirmation link", "Signed up with your number? Nothing to wait for: go straight to step 5."),
 ("4", "To come back later: “I'm a braider”, then “I already have an account: log in”", "Enter your number (or your email) and your password, then tap “Log in”."),
 ("5", "Fill in your name, your city, your area and your WhatsApp number", "The number: 9 digits, without +237."),
 ("6", "Tap “Add photos” and choose photos of YOUR hairstyles", "Up to 12 photos. Clear photos give clients confidence."),
 ("7", "Tick the styles you do", "You can add your price next to each one (optional)."),
 ("8", "At the very bottom, tap “Publish my profile”", ""),
 ("9", "All done! Your profile is online", "Clients can now find you and message you on WhatsApp."),
]
if EN: ETAPES = ETAPES_EN
W = 1080
def wrap(d, txt, f, maxw):
    lines, cur = [], ""
    for m in re.sub(r"« ", "«\u00a0", re.sub(r" »", "\u00a0»", txt)).split(" "):
        t = (cur + " " + m).strip()
        if d.textlength(t, font=f) > maxw and cur: lines.append(cur); cur = m
        else: cur = t
    return lines + [cur]
for num, titre, sous in ETAPES:
    sc = Image.open(f"{SRC}/raw-{num}.png").convert("RGB")
    if sc.width != W: sc = sc.resize((W, round(sc.height * W / sc.width)), Image.LANCZOS)
    tmp = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    ft, fs = ImageFont.truetype(FB, 56), ImageFont.truetype(FR, 40)
    lt = wrap(tmp, titre, ft, W - 230); ls = wrap(tmp, sous, fs, W - 230) if sous else []
    h = 60 + len(lt) * 70 + (20 + len(ls) * 52 if ls else 0) + 50
    im = Image.new("RGB", (W, h + sc.height), VERT); im.paste(sc, (0, h))
    d = ImageDraw.Draw(im)
    d.ellipse((40, 55, 150, 165), fill=OR); d.text((95, 110), num, font=ImageFont.truetype(FB, 72), fill=(24, 35, 28), anchor="mm")
    y = 60
    for l in lt: d.text((185, y), l, font=ft, fill="white"); y += 70
    y += 20
    for l in ls: d.text((185, y), l, font=fs, fill=(252, 239, 208)); y += 52
    d.rectangle((0, h - 12, W, h), fill=OR)
    im.save(f"{OUT}/inscription-{num}.jpg", quality=88)
# Encadré « Notifications » pour l'étape bonus de la vidéo
Image.open(f"{SRC}/raw-bonus.png").convert("RGB").save(f"{OUT}/bonus-notifications.png")
print("ok")
