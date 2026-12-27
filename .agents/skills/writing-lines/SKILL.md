---
name: writing-lines
description: How to write the game's Swedish and English text so it sounds native. Use before adding, rewording, translating or reviewing anything the player reads, such as dialogue, narration, clues, choices, menus and hints.
---

# Writing lines

Every line has to sound **native**: something a Swede would say out loud in Swedish, and a Brit in English. A line can be grammatical and still be a word-for-word copy of the other language.

## Steps

1. **Read who is speaking.** "Language" in [the story bible](../../../docs/story/three-ladles.md#language) has the 1943 manners, the fixed words and how each character talks. Some lines there are broken on purpose.
2. **Write the Swedish first, in Swedish.** Start from what the person wants to say. If an English sentence comes to mind first, drop its wording and keep only the point.
3. **Write the English from the meaning.** Say what the Swedish line does in the scene, a joke included, the way a Brit would. The English goes in `src/english/`, looked up by the exact Swedish text.
4. **Read each new or changed line alone, in each language.** Done when every line has passed all of these:
   - Someone would say it out loud, in these words.
   - Translated word for word into the other language, it does not turn into a stock phrase there. If it does, look up whether the phrase exists in this language too.
   - It makes sense as a reply to the line before it.
   - Anything that sounds foreign belongs to a character who is meant to sound foreign, at that point in the night.
5. **When rewording a choice or a question, keep old saves working.** Saves recognise it by its Swedish text, so add the new and old wording to `REWORDED` in `src/renamed.ts`.
6. **Run `pnpm check`.** It finds missing English, not bad English.
7. **List every new or changed line in your reply and in the pull request**, Swedish and English side by side, so that a person can hear what you missed.

## Keep the voices

The owner said that the writing had got worse. It had been shortened, and the jokes went while the explanations stayed. When a scene has to be shorter:

- **Cut what explains, and keep what only that person would say.** "Jag skulle sälja min egen mor för ett par fickor" tells more about Bullberg than "som pratar oavbrutet".
- **Let people answer each other.** Two short lines that meet are better than one long line that informs.
- **Look for a line in the history before writing a new one:** `git log -S"some words" -- src`. The first versions of the scenes are often the best.
- **What is set up is used, and what is used was set up.** Before cutting a line, search for what later leans on it.

## Swedish that was really English

All of these were in the game.

| Was                                         | Is                                      | Why                                                    |
| ------------------------------------------- | --------------------------------------- | ------------------------------------------------------ |
| Bullberg ställde sig aldrig upp för dig.    | Bullberg ställde aldrig upp för dig.    | "Stood up for". With _sig_ he gets to his feet.        |
| Jag hade rätt om alltihop.                  | Jag hade rätt i alltihop.               | "Right about". You have _rätt i_ something.            |
| Du hade rätt om Kallfors.                   | Du genomskådade Kallfors.               | _Rätt i_ does not work with a person, so use the verb. |
| Det är vad jag heter också.                 | Det heter jag också.                    | "That's what I'm called".                              |
| Det är bara jag som svarar på det. (a name) | Det är bara jag som lystrar till det.   | "Answers to". You _svarar på_ a question.              |
| Om du måste. Det brukar du ju göra.         | Ja, om du nu måste. Det brukar du ju.   | "If you must. You usually do."                         |
| mer i natt än han gjorde på hela förra året | mer i natt än på hela förra året        | "Than he did". Swedish leaves the verb out.            |
| Du kan ändra allt i menyn sedan.            | Du kan ändra dig i menyn om det behövs. | "You can change it all later".                         |
| Ta med Else-Marie in som vittne.            | Ta in Else-Marie som vittne.            | "Bring her in". The particle goes with the verb.       |

## English that was really Swedish

| Was                                                     | Is                                                           | Why                                                      |
| ------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------- |
| as if there were a paper in it                          | as if there were a piece of paper in it                      | _Ett papper_. "A paper" is a newspaper or an essay.      |
| eleven years of savings                                 | eleven years' savings                                        | _Elva års sparpengar_.                                   |
| a smuggler of people                                    | a people smuggler                                            | _Människosmugglare_.                                     |
| Pertti wondered if they were alone. (out loud)          | Pertti asked if they were alone.                             | _Undrade_ can be said out loud. "Wondered" is a thought. |
| answers something about three ladles                    | answers with something about three ladles                    | _Svarar något om_.                                       |
| The stove catches.                                      | The fire catches.                                            | _Kaminen tar sig_.                                       |
| "It weighs almost nothing." "Neither does your wallet." | "It weighs almost nothing." "The same goes for your wallet." | "Neither" needs a "not" before it.                       |

## Settled

The owner has decided these, so leave them as they are:

- Squeaky toys _gnisslar_ and are _gnissliga_. Not _piper_.
- Sounds in the dark say plainly what is heard, such as _någon annan kastar på_. Not what they are like, as in _det låter som en fråga_, which is contrived.

When the owner corrects a line, add it here or to a table above in the same pull request.
