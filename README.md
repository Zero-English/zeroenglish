# Zero English

<div align="center">

# 🇧🇩📖 Zero English

**A completely free and open-source platform to learn English from zero.**

Built for Bangla(Bengali) speakers with a full bilingual learning experience.

[Features](#features) •
[Getting Started](#getting-started) •
[Contributing](#contributing) •
[License](#license)

</div>

---

## 📌 About

Zero English is an open-source English learning platform designed primarily for Bengali speakers.

Our mission is simple:

> **Make English learning accessible, free, and understandable for everyone.**

Unlike traditional learning platforms, Zero English provides:

- 🇧🇩 Bengali explanations and meanings
- 🇺🇸 English definitions and examples
- 📚 Structured vocabulary learning
- 🔓 Completely free access
- 🌍 Open-source development

---

## ✨ Features

### 📖 Vocabulary Learning

Learn English words with:

- Bengali meanings
- English definitions
- Example sentences
- Pronunciation support (planned)
- Synonyms and antonyms (planned)

Example:

```json
{
    "id": 1,
    "word": "a, an",
    "meaningBn": "একটি; একজন; কোনো (অনির্দিষ্ট ব্যক্তি, বস্তু বা বিষয় বোঝাতে ব্যবহৃত)",
    "definitionEn": "Used before a singular countable noun when referring to a person or thing for the first time."
}
```

---

## 🚀 Tech Stack

### Frontend

- React
- TypeScript
- Vite

### Backend

- Next.js
- TypeScript
- PostgreSQL
- Prisma ORM

### Development Tools

- GitHub
- GitHub Issues
- Pull Requests
- Conventional Commits

---

## 🛠 Getting Started

### Prerequisites

Make sure you have installed:

- Node.js (LTS)
- npm
- PostgreSQL

---

### Clone the Repository

```bash
git clone https://github.com/your-org/zeroenglish.git
```

```bash
cd zeroenglish
```

---

### Install Dependencies

```bash
npm install
```

---

### Setup Environment Variables

Create a `.env` file:

```env
DATABASE_URL=
```

---

### Run the Development Server

```bash
npm run dev
```

### Run Integration Tests

Docker must be running. This command creates and removes an isolated PostgreSQL database, starts the API on port 43003, and runs the integration tests:

```bash
npm run test:integration
```

---

## 📂 Project Structure

```text
zeroenglish/
├── apps/
│   └── api/
│
├── packages/
│   ├── ui/
│   ├── database/
│   └── shared/
│
├── docs/
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

> This structure may evolve as the project grows.

---

## 🤝 Contributing

We welcome contributions from everyone.

If you'd like to contribute:

1. Fork the repository
2. Create a new branch

```bash
git checkout -b feat/your-feature-name
```

3. Commit your changes

```bash
git commit -m "feat: add vocabulary search"
```

4. Push your branch

```bash
git push origin feat/your-feature-name
```

5. Open a Pull Request

Please read the `CONTRIBUTING.md` guide before contributing.

---

## 🗺 Roadmap

### Version 1.0

- [ ] Vocabulary database
- [ ] Search functionality
- [ ] Word details page
- [ ] Bengali meanings
- [ ] Example sentences
- [ ] Responsive UI

### Future Plans

- [ ] Pronunciation audio
- [ ] User accounts
- [ ] Progress tracking
- [ ] Quizzes
- [ ] Flashcards
- [ ] Mobile app
- [ ] Offline support

---

## ❤️ Maintainers

Built and maintained by:

- Md. Mahir Asef
- Project Contributors

---

## 📄 License

This project is licensed under the MIT License.

See the `LICENSE` file for more information.

---

<div align="center">

Made with ❤️ for English learners in Bangladesh.

</div>
