# ConvoPro1 - Project Context & Conversation Dataset Documentation

## 1. Project Overview & Goal

**ConvoPro1** is a dataset and foundation for building a modern, interactive English conversation learning and practice web application.

The conversational content has been systematically extracted and categorized from `Workbook.pdf` (from the *Learn To Speak English* comprehensive language curriculum). 

Instead of keeping all conversations in an unwieldy single document, the data has been structured into clean, categorized, dual-format assets (**JSON** and **Markdown**) located in `convo data/`.

---

## 2. Directory Structure

```text
convoPro1/
├── Workbook.pdf                    # Original source PDF (166 pages)
├── extract_conversations.py        # Automated extraction & validation script
├── convo data/                     # Extracted conversation datasets
│   ├── index.json                  # Master catalog for website routing & search
│   ├── README.md                   # Quick reference overview
│   ├── basic_phrases/              # 5 Modules (Expressions, Introductions, etc.)
│   │   ├── 01_greetings_and_farewells.json / .md
│   │   ├── 02_getting_information.json / .md
│   │   ├── 03_introductions.json / .md
│   │   ├── 04_getting_acquainted.json / .md
│   │   └── 05_making_friends.json / .md
│   ├── travel/                     # 8 Real-life travel dialogues
│   │   ├── 01_immigration_and_customs.json / .md
│   │   ├── 02_changing_money.json / .md
│   │   ├── 03_public_transportation.json / .md
│   │   ├── 04_checking_into_a_hotel.json / .md
│   │   ├── 05_making_a_phone_call.json / .md
│   │   ├── 06_renting_a_car.json / .md
│   │   ├── 07_asking_for_directions.json / .md
│   │   └── 08_a_flight_to_the_west_coast.json / .md
│   ├── business/                   # 8 Professional & legal dialogues
│   │   ├── 09_making_an_appointment.json / .md
│   │   ├── 10_meeting_an_attorney.json / .md
│   │   ├── 11_applying_for_a_credit_card.json / .md
│   │   ├── 12_a_washington_traffic_jam.json / .md
│   │   ├── 13_an_invitation.json / .md
│   │   ├── 14_california_dreaming.json / .md
│   │   ├── 15_a_business_lunch.json / .md
│   │   └── 16_collecting_your_inheritance.json / .md
│   └── everyday_life/              # 14 Practical daily situation dialogues
│       ├── 17_dining_out.json / .md
│       ├── 18_at_the_movies.json / .md
│       ├── 19_shopping_at_the_mall.json / .md
│       ├── 20_finding_an_apartment.json / .md
│       ├── 21_moving_day.json / .md
│       ├── 22_shopping_for_groceries.json / .md
│       ├── 23_at_the_laundry.json / .md
│       ├── 24_at_the_gas_station.json / .md
│       ├── 25_car_trouble.json / .md
│       ├── 26_a_fender_bender_in_chicago.json / .md
│       ├── 27_a_household_emergency.json / .md
│       ├── 28_under_the_weather.json / .md
│       ├── 29_at_the_doctors_office.json / .md
│       └── 30_at_the_dentists_office.json / .md
└── context/
    └── context.md                  # This file
```

---

## 3. Dataset Summary & Statistics

- **Total Modules**: 35 modules
  - **30 Full Dialogues**: 8 Travel, 8 Business, 14 Everyday Life
  - **5 Basic Phrases Modules**: 129 curated phrases across 16 sub-topics
- **Protagonist Dual Tracks**:
  - **Story Mode**: Narrated from the perspective of **Alex** (visiting relatives, handling business, traveling across the US).
  - **Action Mode**: Interactive roleplay alternate from the perspective of **Maria** (female protagonist with modified contextual details).
- **Speakers**: Over 40 distinct speaker roles (Agents, Tellers, Attorneys, Plumbers, Doctors, Clerks, Friends, etc.).
- **Typography & Encoding**: Clean UTF-8 formatting with standard ASCII quotes and apostrophes (`'`, `"`) replacing corrupted PDF glyphs, and sentence-wrap continuity verified.

---

## 4. Data Schemas

### A. Dialogue JSON Schema (`travel/*.json`, `business/*.json`, `everyday_life/*.json`)

```json
{
  "id": "travel_01",
  "slug": "01_immigration_and_customs",
  "title": "Immigration and Customs",
  "category": "Travel",
  "category_slug": "travel",
  "book_page": 7,
  "pdf_page": 15,
  "speakers": ["Alex", "Cust. Agent", "Imm. Agent", "Maria"],
  "story": {
    "protagonist": "Alex",
    "turn_count": 15,
    "turns": [
      {
        "speaker": "Imm. Agent",
        "text": "Good afternoon."
      },
      {
        "speaker": "Alex",
        "text": "Yes, here it is, and here's my visa."
      }
    ]
  },
  "action": {
    "protagonist": "Maria",
    "turn_count": 13,
    "turns": [
      {
        "speaker": "Imm. Agent",
        "text": "Good afternoon. May I see your passport please?"
      },
      {
        "speaker": "Maria",
        "text": "Yes, here it is, and here's my visa."
      }
    ]
  }
}
```

### B. Basic Phrases JSON Schema (`basic_phrases/*.json`)

```json
{
  "id": "basics_01",
  "slug": "01_greetings_and_farewells",
  "title": "Greetings and Farewells",
  "category": "Basic Phrases",
  "category_slug": "basic_phrases",
  "book_page": 1,
  "pdf_page": 9,
  "sections": [
    {
      "subheading": "WHAT TO SAY FIRST",
      "phrases": [
        "Hi.",
        "Hello.",
        "Good morning.",
        "Good evening."
      ]
    },
    {
      "subheading": "I'M OK, YOU'RE OK",
      "phrases": [
        "How are you?",
        "How's it going?",
        "Fine, thanks."
      ]
    }
  ]
}
```

### C. Master Catalog Schema (`convo data/index.json`)

Contains top-level metadata and an array `items` where each item provides `id`, `type`, `title`, `category`, `category_slug`, `book_page`, `story_turns`, `action_turns`, `speakers`, `json_path`, and `md_path`.

---

## 5. Website Implementation Recommendations

When building the frontend web application with this data:

1. **Framework Options**:
   - Modern React / Next.js (App Router), Vite + React, or Astro for instant static content generation.
2. **Key Feature Ideas**:
   - **Interactive Roleplay Chat**: User selects a dialogue and chooses to play as the protagonist (Alex or Maria) or the interlocutor. Turns are hidden and revealed step-by-step as the user practices speaking or clicks "Next Turn".
   - **Text-to-Speech (TTS) Integration**: Use Web Speech API (`window.speechSynthesis`) to voice each turn automatically with native English voices.
   - **Scenario Categorization & Filtering**: Filter by category badge (`Travel`, `Business`, `Everyday Life`, `Basics`), search by keyword or speaker role.
   - **Flashcard Mode**: Flip cards for Basic Phrases to test memory and pronunciation.
   - **Audio Recording / Speech Recognition**: Use Web Speech Recognition API (`webkitSpeechRecognition`) to let learners speak the protagonist's line and grade their accuracy.

---

## 6. Maintenance & Re-generation

If `Workbook.pdf` is updated or new categories are added, re-run the extraction script:
```powershell
python "c:\Users\toufi\OneDrive\Documents\Github Files\sideworks\convoPro1\extract_conversations.py"
```

---

## 7. Web Application Architecture & Implementation

A full-stack, responsive English conversation practice web application has been built in `convoPro1` to provide learners with an interactive, pedagogical practice environment.

### 7.1 Tech Stack
- **Framework**: Next.js 14 (App Router) + React 18.
- **Styling**: Pure Vanilla CSS with a responsive design token system, dark slate aesthetic, glassmorphic surfaces, and Google Fonts (`Outfit` & `Inter`).
- **Database**: MongoDB (via Mongoose) with dual-layer fallback (offline guest `localStorage` + cloud MongoDB synchronization).
- **Authentication**: Stateless JSON Web Tokens (JWT) stored in HTTP-only cookies and Authorization headers, with bcrypt password hashing.
- **Speech & Pronunciation**: Native browser Web Speech API (`window.speechSynthesis`) for turn-by-turn and full dialogue pronunciation playback.

### 7.2 Core Learning & Review Loops
1. **Interactive Conversation Flashcards**:
   - Renders dialogue turns between protagonist and interlocutor.
   - Dual-track toggle: Alex (Story Mode) vs. Maria (Action Mode).
   - Roleplay practice mode: Hides protagonist lines so learners can practice speaking aloud before clicking to reveal.
   - Categorized Basic Phrases modules with instant pronunciation buttons.
2. **"I have Done" Flow**:
   - Marks conversation card as completed.
   - Triggers celebratory confetti micro-interaction.
   - Moves card from the active practice deck into the **Done Section**.
   - Dynamically recalculates the **Universal Progress Bar**.
   - Shuffles and presents the next uncompleted conversation card.
3. **"Send me again" Flow**:
   - Re-queues the current conversation card into the active practice pool.
   - Guarantees the conversation will reappear randomly in future practice sessions like other cards.
   - Smoothly slides to the next available conversation card.
4. **"Done Section"**:
   - Dedicated view showcasing all completed conversations.
   - Provides quick review and pronunciation playback.
   - Features **"Move back to Practice"** button on every completed card to return it to the active pool and dynamically decrement the progress bar.
5. **Universal Progress Bar**:
   - Prominently anchored across the application.
   - Live metrics: Percentage completed (`%`), Completed count, Left to practice count, Total modules (`35`).
   - Breakdown chips for Travel, Business, Everyday Life, and Basic Phrases.

### 7.3 Data Schemas & API Endpoints
- **User Schema (`models/User.js`)**: `email`, `username`, `password` (bcrypt hash), `createdAt`.
- **Progress Schema (`models/Progress.js`)**: `userId`, `doneCardIds` (array), `sendAgainIds` (array), `completedAtMap`, `lastActiveCardId`.
- **API Routes**:
  - `GET /api/conversations`: Returns all 35 modules, category counts, and metadata.
  - `POST /api/auth/register`: Signs up user, merges guest progress.
  - `POST /api/auth/login`: Authenticates user, issues JWT cookie.
  - `GET /api/auth/me`: Verifies active session and fetches cloud progress.
  - `POST /api/auth/logout`: Clears JWT cookie.
  - `GET /api/progress`: Fetches current user progress.
  - `POST /api/progress`: Automatically saves updated card completion states to MongoDB.

### 7.4 Environment Configuration (`.env.example`)
- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: Secret key for JWT signing.
- `PORT`: Server port (default 3000).

---

Next AI: When you read this context.md file, update this md file with your latest context, progress, and architectural decisions.
