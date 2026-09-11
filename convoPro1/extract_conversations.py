import os
import json
import re
import pypdf

# Define base paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PDF_PATH = os.path.join(BASE_DIR, "Workbook.pdf")
DATA_DIR = os.path.join(BASE_DIR, "convo data")

# Known speakers list sorted by length descending
KNOWN_SPEAKERS = [
    "Flight Attndt.", "Credit Empl.", "1st Manager", "2nd Manager", "1st Motorist",
    "2nd Motorist", "1st Neighbor", "2nd Neighbor", "Bank Teller", "Desk Clerk",
    "Ticket Agent", "Trans. Agent", "Rental Agent", "Cust. Agent", "Imm. Agent",
    "Prod. Clerk", "AAA Agent", "HP Officer", "Mr. Jones", "Mrs. Jones", "Mr. Young",
    "Alex", "Maria", "Attendant", "Baker", "Butcher", "Cashier", "Clerk", "Colleague",
    "Dentist", "Doctor", "Hostess", "Nurse", "Officer", "Operator", "Plumber",
    "Salesperson", "Secretary", "Waiter", "Attorney", "Mechanic", "Passenger",
    "Manager", "Motorist", "Neighbor"
]
KNOWN_SPEAKERS.sort(key=lambda s: len(s), reverse=True)

# Dialogues metadata
# (pdf_page, book_page, category_slug, category_name, file_slug, title)
DIALOGUES = [
    # TRAVEL (8)
    (15, 7, "travel", "Travel", "01_immigration_and_customs", "Immigration and Customs"),
    (16, 8, "travel", "Travel", "02_changing_money", "Changing Money"),
    (17, 9, "travel", "Travel", "03_public_transportation", "Public Transportation"),
    (18, 10, "travel", "Travel", "04_checking_into_a_hotel", "Checking into a Hotel"),
    (19, 11, "travel", "Travel", "05_making_a_phone_call", "Making a Phone Call"),
    (20, 12, "travel", "Travel", "06_renting_a_car", "Renting a Car"),
    (21, 13, "travel", "Travel", "07_asking_for_directions", "Asking for Directions"),
    (22, 14, "travel", "Travel", "08_a_flight_to_the_west_coast", "A Flight to the West Coast"),
    # BUSINESS (8)
    (23, 15, "business", "Business", "09_making_an_appointment", "Making an Appointment"),
    (24, 16, "business", "Business", "10_meeting_an_attorney", "Meeting an Attorney"),
    (25, 17, "business", "Business", "11_applying_for_a_credit_card", "Applying for a Credit Card"),
    (26, 18, "business", "Business", "12_a_washington_traffic_jam", "A Washington Traffic Jam"),
    (27, 19, "business", "Business", "13_an_invitation", "An Invitation"),
    (28, 20, "business", "Business", "14_california_dreaming", "California Dreaming"),
    (29, 21, "business", "Business", "15_a_business_lunch", "A Business Lunch"),
    (30, 22, "business", "Business", "16_collecting_your_inheritance", "Collecting Your Inheritance"),
    # EVERYDAY LIFE (14)
    (31, 23, "everyday_life", "Everyday Life", "17_dining_out", "Dining Out"),
    (32, 24, "everyday_life", "Everyday Life", "18_at_the_movies", "At the Movies"),
    (33, 25, "everyday_life", "Everyday Life", "19_shopping_at_the_mall", "Shopping at the Mall"),
    (34, 26, "everyday_life", "Everyday Life", "20_finding_an_apartment", "Finding an Apartment"),
    (35, 27, "everyday_life", "Everyday Life", "21_moving_day", "Moving Day"),
    (36, 28, "everyday_life", "Everyday Life", "22_shopping_for_groceries", "Shopping for Groceries"),
    (37, 29, "everyday_life", "Everyday Life", "23_at_the_laundry", "At the Laundry"),
    (38, 30, "everyday_life", "Everyday Life", "24_at_the_gas_station", "At the Gas Station"),
    (39, 31, "everyday_life", "Everyday Life", "25_car_trouble", "Car Trouble"),
    (40, 32, "everyday_life", "Everyday Life", "26_a_fender_bender_in_chicago", "A Fender Bender in Chicago"),
    (41, 33, "everyday_life", "Everyday Life", "27_a_household_emergency", "A Household Emergency"),
    (42, 34, "everyday_life", "Everyday Life", "28_under_the_weather", "Under the Weather"),
    (43, 35, "everyday_life", "Everyday Life", "29_at_the_doctors_office", "At the Doctor's Office"),
    (44, 36, "everyday_life", "Everyday Life", "30_at_the_dentists_office", "At the Dentist's Office")
]

# Basic Phrases metadata
# (pdf_page, book_page, file_slug, title)
BASIC_PHRASES = [
    (9, 1, "01_greetings_and_farewells", "Greetings and Farewells"),
    (10, 2, "02_getting_information", "Getting Information"),
    (11, 3, "03_introductions", "Introductions"),
    (12, 4, "04_getting_acquainted", "Getting Acquainted"),
    (13, 5, "05_making_friends", "Making Friends")
]

def clean_text(t):
    return (t.replace('\u2019', "'")
             .replace('\u2018', "'")
             .replace('\u201c', '"')
             .replace('\u201d', '"')
             .replace('\u2014', ' -- '))

def parse_dialogue_turns(lines):
    turns = []
    current_speaker = None
    current_text = []
    
    for l in lines:
        if re.search(r'LTSEdia|\d{1,2}/\d{1,2}/\d{2,4}|^\d+$|^Business$|^Everyday Life$|^Travel$', l, re.IGNORECASE):
            continue
            
        found_spk = None
        remainder = ""
        for spk in KNOWN_SPEAKERS:
            if l.startswith(spk + " "):
                cand_rem = l[len(spk)+1:].strip()
                # Check for line-wrap that accidentally has speaker prefix (e.g. "Maria in beautiful...")
                if cand_rem and cand_rem[0].islower():
                    continue
                found_spk = spk
                remainder = cand_rem
                break
                
        if found_spk:
            if current_speaker is not None:
                turns.append({
                    "speaker": current_speaker,
                    "text": " ".join(current_text).strip()
                })
            current_speaker = found_spk
            current_text = [remainder]
        else:
            if current_speaker is not None:
                clean_l = l
                # If wrapped line had an accidental speaker prefix before lowercase word
                for spk in ["Maria ", "Alex "]:
                    if clean_l.startswith(spk) and len(clean_l) > len(spk) and clean_l[len(spk)].islower():
                        clean_l = clean_l[len(spk):]
                current_text.append(clean_l.strip())
                
    if current_speaker is not None:
        turns.append({
            "speaker": current_speaker,
            "text": " ".join(current_text).strip()
        })
        
    return turns

def parse_basic_phrases_page(lines):
    sections = []
    current_heading = None
    current_items = []
    
    for l in lines:
        if re.search(r'LTSEbsc|\d{1,2}/\d{1,2}/\d{2,4}|^\d+$|^Basics$|^Basic Phrases$|^LEARN TO SPEAK ENGLISH$', l, re.IGNORECASE):
            continue
        
        # Genuine subheadings in Basic Phrases are uppercase and end with : or ?
        is_heading = (l.endswith(':') or l.endswith('?')) and l.isupper()
            
        if is_heading:
            if current_heading is not None and current_items:
                sections.append({
                    "subheading": current_heading,
                    "phrases": current_items
                })
            current_heading = l.rstrip(':').strip()
            current_items = []
        else:
            if current_heading is not None:
                current_items.append(l.strip())
                
    if current_heading and current_items:
        sections.append({
            "subheading": current_heading,
            "phrases": current_items
        })
        
    return sections

def dialogue_to_markdown(data):
    md = []
    md.append("---")
    md.append(f"id: \"{data['id']}\"")
    md.append(f"title: \"{data['title']}\"")
    md.append(f"category: \"{data['category']}\"")
    md.append(f"book_page: {data['book_page']}")
    md.append("protagonists:")
    md.append("  story: \"Alex\"")
    md.append("  action: \"Maria\"")
    md.append(f"story_turn_count: {len(data['story']['turns'])}")
    md.append(f"action_turn_count: {len(data['action']['turns'])}")
    speakers_list = sorted(list(set([t['speaker'] for t in data['story']['turns']] + [t['speaker'] for t in data['action']['turns']])))
    md.append(f"speakers: {json.dumps(speakers_list)}")
    md.append("---\n")
    
    md.append(f"# {data['title']}\n")
    md.append(f"**Category**: {data['category']}  ")
    md.append(f"**Book Page**: {data['book_page']}\n")
    
    md.append("## Story Dialogue (Alex)\n")
    for t in data['story']['turns']:
        md.append(f"- **{t['speaker']}**: {t['text']}")
    md.append("\n---\n")
    
    md.append("## Action Dialogue (Maria)\n")
    for t in data['action']['turns']:
        md.append(f"- **{t['speaker']}**: {t['text']}")
    md.append("")
    
    return "\n".join(md)

def basic_phrases_to_markdown(data):
    md = []
    md.append("---")
    md.append(f"id: \"{data['id']}\"")
    md.append(f"title: \"{data['title']}\"")
    md.append(f"category: \"{data['category']}\"")
    md.append(f"book_page: {data['book_page']}")
    total_phrases = sum(len(s['phrases']) for s in data['sections'])
    md.append(f"total_phrases: {total_phrases}")
    md.append("---\n")
    
    md.append(f"# {data['title']}\n")
    md.append(f"**Category**: {data['category']}  ")
    md.append(f"**Book Page**: {data['book_page']}\n")
    
    for s in data['sections']:
        md.append(f"### {s['subheading']}\n")
        for p in s['phrases']:
            md.append(f"- {p}")
        md.append("")
        
    return "\n".join(md)

def main():
    print(f"Reading PDF: {PDF_PATH}")
    reader = pypdf.PdfReader(PDF_PATH)
    
    catalog = {
        "metadata": {
            "source": "Workbook.pdf",
            "title": "Learn To Speak English - Conversation Dataset",
            "total_modules": len(BASIC_PHRASES) + len(DIALOGUES),
            "categories": ["basic_phrases", "travel", "business", "everyday_life"],
            "total_dialogues": len(DIALOGUES),
            "total_basic_modules": len(BASIC_PHRASES)
        },
        "items": []
    }
    
    # 1. Process Basic Phrases
    print("\n--- Processing Basic Phrases ---")
    bp_dir = os.path.join(DATA_DIR, "basic_phrases")
    os.makedirs(bp_dir, exist_ok=True)
    
    for pdf_p, book_p, slug, title in BASIC_PHRASES:
        raw = clean_text(reader.pages[pdf_p - 1].extract_text())
        lines = [l.strip() for l in raw.split('\n') if l.strip()]
        sections = parse_basic_phrases_page(lines)
        
        clean_sections = sections
            
        data = {
            "id": f"basics_{slug[:2]}",
            "slug": slug,
            "title": title,
            "category": "Basic Phrases",
            "category_slug": "basic_phrases",
            "book_page": book_p,
            "pdf_page": pdf_p,
            "sections": clean_sections
        }
        
        json_path = os.path.join(bp_dir, f"{slug}.json")
        md_path = os.path.join(bp_dir, f"{slug}.md")
        
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
            
        with open(md_path, "w", encoding="utf-8") as f:
            f.write(basic_phrases_to_markdown(data))
            
        phrase_count = sum(len(s['phrases']) for s in clean_sections)
        print(f"Created: {slug} ({phrase_count} phrases in {len(clean_sections)} sections)")
        
        catalog["items"].append({
            "id": data["id"],
            "type": "basic_phrases",
            "title": data["title"],
            "category": data["category"],
            "category_slug": data["category_slug"],
            "book_page": data["book_page"],
            "phrase_count": phrase_count,
            "json_path": f"basic_phrases/{slug}.json",
            "md_path": f"basic_phrases/{slug}.md"
        })
        
    # 2. Process Dialogues
    print("\n--- Processing Dialogues ---")
    for pdf_p, book_p, cat_slug, cat_name, slug, title in DIALOGUES:
        cat_dir = os.path.join(DATA_DIR, cat_slug)
        os.makedirs(cat_dir, exist_ok=True)
        
        raw = clean_text(reader.pages[pdf_p - 1].extract_text())
        lines = [l.strip() for l in raw.split('\n') if l.strip()]
        
        s_idx = -1
        a_idx = -1
        for i, l in enumerate(lines):
            if l == "Story" and s_idx == -1:
                s_idx = i
            elif l == "Action" and a_idx == -1:
                a_idx = i
                
        story_turns = parse_dialogue_turns(lines[s_idx+1:a_idx])
        action_turns = parse_dialogue_turns(lines[a_idx+1:])
        
        all_speakers = sorted(list(set([t["speaker"] for t in story_turns] + [t["speaker"] for t in action_turns])))
        
        data = {
            "id": f"{cat_slug}_{slug[:2]}",
            "slug": slug,
            "title": title,
            "category": cat_name,
            "category_slug": cat_slug,
            "book_page": book_p,
            "pdf_page": pdf_p,
            "speakers": all_speakers,
            "story": {
                "protagonist": "Alex",
                "turn_count": len(story_turns),
                "turns": story_turns
            },
            "action": {
                "protagonist": "Maria",
                "turn_count": len(action_turns),
                "turns": action_turns
            }
        }
        
        json_path = os.path.join(cat_dir, f"{slug}.json")
        md_path = os.path.join(cat_dir, f"{slug}.md")
        
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
            
        with open(md_path, "w", encoding="utf-8") as f:
            f.write(dialogue_to_markdown(data))
            
        print(f"Created: [{cat_slug}] {slug} (Story: {len(story_turns)} turns, Action: {len(action_turns)} turns)")
        
        catalog["items"].append({
            "id": data["id"],
            "type": "dialogue",
            "title": data["title"],
            "category": data["category"],
            "category_slug": data["category_slug"],
            "book_page": data["book_page"],
            "story_turns": len(story_turns),
            "action_turns": len(action_turns),
            "speakers": all_speakers,
            "json_path": f"{cat_slug}/{slug}.json",
            "md_path": f"{cat_slug}/{slug}.md"
        })
        
    # 3. Master index.json
    index_path = os.path.join(DATA_DIR, "index.json")
    with open(index_path, "w", encoding="utf-8") as f:
        json.dump(catalog, f, indent=2, ensure_ascii=False)
    print(f"\nGenerated master index: {index_path}")
    
    # 4. Generate convo data README.md
    readme_path = os.path.join(DATA_DIR, "README.md")
    with open(readme_path, "w", encoding="utf-8") as f:
        f.write("# Conversation Dataset (`convo data`)\n\n")
        f.write("This directory contains structured conversation datasets extracted from `Workbook.pdf`.\n\n")
        f.write("## Overview\n\n")
        f.write(f"- **Total Modules**: {catalog['metadata']['total_modules']}\n")
        f.write(f"- **Dialogues**: {catalog['metadata']['total_dialogues']} (in Travel, Business, Everyday Life)\n")
        f.write(f"- **Basic Phrase Sections**: {catalog['metadata']['total_basic_modules']}\n")
        f.write("- **Formats Available**: Both JSON (`.json`) and Markdown (`.md`) for every module\n")
        f.write("- **Master Catalog**: [`index.json`](./index.json)\n\n")
        f.write("## Categories\n\n")
        f.write("1. **`basic_phrases/`**: Essential greetings, expressions, introductions, and everyday questions.\n")
        f.write("2. **`travel/`**: 8 real-life travel scenarios (airport, hotel, car rental, transport, directions).\n")
        f.write("3. **`business/`**: 8 formal and professional scenarios (appointments, attorney, credit cards, business lunch).\n")
        f.write("4. **`everyday_life/`**: 14 daily situations (dining, shopping, medical, emergencies, apartment hunting).\n\n")
        f.write("## Using this data for a Website\n\n")
        f.write("- Use `index.json` to generate routes, navigation links, and category cards.\n")
        f.write("- Load individual `.json` files to render interactive dialogue interfaces (e.g., chat simulators, dual-character practice).\n")
        f.write("- Use `.md` files for static generation or markdown readers.\n")
    print(f"Generated README: {readme_path}")

if __name__ == "__main__":
    main()
