# Conversation Dataset (`convo data`)

This directory contains structured conversation datasets extracted from `Workbook.pdf`.

## Overview

- **Total Modules**: 35
- **Dialogues**: 30 (in Travel, Business, Everyday Life)
- **Basic Phrase Sections**: 5
- **Formats Available**: Both JSON (`.json`) and Markdown (`.md`) for every module
- **Master Catalog**: [`index.json`](./index.json)

## Categories

1. **`basic_phrases/`**: Essential greetings, expressions, introductions, and everyday questions.
2. **`travel/`**: 8 real-life travel scenarios (airport, hotel, car rental, transport, directions).
3. **`business/`**: 8 formal and professional scenarios (appointments, attorney, credit cards, business lunch).
4. **`everyday_life/`**: 14 daily situations (dining, shopping, medical, emergencies, apartment hunting).

## Using this data for a Website

- Use `index.json` to generate routes, navigation links, and category cards.
- Load individual `.json` files to render interactive dialogue interfaces (e.g., chat simulators, dual-character practice).
- Use `.md` files for static generation or markdown readers.
