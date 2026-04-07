/* eslint-disable operator-linebreak */
/* eslint-disable quotes */
/* eslint-disable space-before-function-paren */
/* eslint-disable semi */
'use strict';

// https://grandecinema3.tre.it/winday-wordle/home?hideapploader=Y
// https://rewarding.windtre.it/sso?extensionParamValue=BI56664z2Fih/jBkAgOGa8rIUYC8T5Kev8FqfnB3kua+gT3H8qL7QZa1/3Dxv5d4wbEhG11TmF8QH04uBA7Wlw4adnqMeWKNXqsJSWd2hUI=&ver=pwa&mode=desktop

async function main() {
  const contorno = document.querySelector("#keyboard-cont");
  const keyboard = Array.from(contorno.querySelectorAll(".keyboard-button"));
  const enter = document.querySelector("button.keyboard-button");
  const gameElement = document.querySelector("#game-board");
  const allTiles = Array.from(gameElement.querySelectorAll(".letter-box"));



  const MAX_ATTEMPTS = 5;
  const ATTEMPT_LENGTH = 5;
  const WEIGHT_ENTROPY = 1;
  const WEIGHT_POPULARITY = 0.5;

  const ALL_WORDS = new Map();

  let nonesistenti =[];

  let finitoparole = 0;

  function arrayCompare(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function arraySort(array, computeValue) { array.sort((a, b) => computeValue(a) - computeValue(b)); }
  function arrayRemove(array, element) {
    const index = array.indexOf(element);
    array.splice(index, 1);
  }

  async function loadWords() {
    const wordsUrl = chrome.runtime.getURL("data/words.txt");
    const wordsResponse = await fetch(wordsUrl);
    const words = (await wordsResponse.text()).split("\n");

    const popularityUrl = chrome.runtime.getURL("data/popularity.txt");
    const popularityResponse = await fetch(popularityUrl);
    const popularWords = (await popularityResponse.text()).split("\n");

    const ALL_WORDS_SET = new Set();
    for (const word of words) ALL_WORDS_SET.add(word);
    for (let index = 0; index < popularWords.length; index++) {
      const word = popularWords[index].trim();
      if (!ALL_WORDS_SET.has(word)) continue;
      ALL_WORDS.set(word, index);
    }
    for (const word of ALL_WORDS_SET) {
      if (!ALL_WORDS.has(word)) ALL_WORDS.set(word, popularWords.length);
    }
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  class Game {
    constructor() {
      this.guesser = new Guesser(this);
      this.codemaker = new WordleReader(this);
      this.attempts = [];
    }

    get didWin() {
      return this.attempts.length <= MAX_ATTEMPTS &&
        this.attempts[this.attempts.length - 1].response.every(status => status === "correct");
    }

    get didLose() {
      return this.attempts.length >= MAX_ATTEMPTS;
    }

    async playTurn() {
      const guess = this.guesser.getGuess();
      if (guess === undefined) 
      {
        finitoparole = 1;
        return false;
      }
        const response = await this.codemaker.getResponse(guess);
      if(nonesistenti.includes(guess)==false)
      {
        this.attempts.push({ guess, response });
      }
      

    }

    async loop() {
      while (true) {
        const canContinue = await this.playTurn();
        if (canContinue === false) return;
        if (this.didWin) 
        {
          break;
        }
        else if (this.didLose) {
          finitoparole = 1;
          break;
        }
      }
    }
  }

  class Guesser {
    constructor(game) { this.game = game; }

    getGuess() {
      /* Computes a guess based on the previous responses. */
      if (this.game.attempts.length === 0) { return "rosea"; }
      const guesses = [];
      for (const possibleWord of ALL_WORDS.keys()) {
        if (this.game.attempts.includes(possibleWord) || nonesistenti.includes(possibleWord)) continue;
        if (this.game.attempts.every(attempt => {
          const simulatedResponse = WordleReader.simulateResponse(possibleWord, attempt.guess);
          return arrayCompare(attempt.response, simulatedResponse);
        })) {
          guesses.push(possibleWord);
        }
      }
      if (guesses.length === 0) {
        return;
      }
      arraySort(guesses, function(word) {
        // duplicity = reverse of entropy (0-1): less is better
        const duplicity = word.length / new Set(word).size;
        // popularity = ranking: (0-1), less is better (eg, 1st place)
        const popularity = ALL_WORDS.get(word) / ALL_WORDS.size;
        // [0, 1] + [0, 1] = [0, 2]
        const result = (duplicity * WEIGHT_ENTROPY) + (popularity * WEIGHT_POPULARITY);
        return result;
      });
      return guesses[0];
    }
  }

  class WordleReader {
    constructor(game) { this.game = game; }

    static simulateResponse(code, guess) {
      /* Returns a response for [guess] using Wordle's format, as if [code] is the word. */
      const result = Array(ATTEMPT_LENGTH);
      const mapping = new Map();

      for (let index = 0; index < code.length; index++) {
        const letter = code[index];
        if (!mapping.has(letter)) mapping.set(letter, []);
        mapping.get(letter).push(index);
      }

      const queue = [];
      for (let index = 0; index < ATTEMPT_LENGTH; index++) {
        const letter = code[index];
        if (letter === guess[index]) {
          arrayRemove(mapping.get(letter), index);
          result[index] = "correct";
        } else {
          queue.push(index);
        }
      }

      for (const index of queue) {
        const letter = guess[index];
        if (!mapping.has(letter) || mapping.get(letter).length === 0) result[index] = "absent";
        else if (!mapping.get(letter).includes(index)) {
          result[index] = "present";
          mapping.get(letter).pop();
        }
      }
      return result;
    }

    async getResponse(guess) {
      /* Enters the word and reads the Wordle page for the response */
      // Enter each letter by pressing on the on-screen (GUI) keyboard
      const row = this.game.attempts.length;
      for (const letter of guess) {
        const key = keyboard.find(button => button.textContent === letter);
        key.click();
      }
      enter.click();
      await sleep(200);

      if (document.querySelector("body").classList.contains("swal2-toast-shown"))
      {
        await sleep(150);
        for(let i = 0; i<5; i++)
        {
          document.querySelector("#deleteBtn").click();
        }
        nonesistenti.push(guess);
      }
      await sleep(1500);

      // Read all the tiles that correspond to the response
      const response = [];
      for (let letter = 0; letter < guess.length; letter++) {
        const tile = allTiles[row * guess.length + letter];
        let tileresponse;
        if (tile.classList.contains("radial-grey"))
        {
          tileresponse="absent";
        }
        if (tile.classList.contains("radial-blue"))
        {
          tileresponse="present";
        }
        if (tile.classList.contains("radial-orange"))
        {
          tileresponse="correct";
        }

        response.push(tileresponse);
      }
      return response;
    }
  }

  
  await loadWords();
  let  game = new Game();
  //await game.loop();
  while (true){
    game = new Game();
    await game.loop();
    await sleep(500);
    if (finitoparole == 0)
    {
      let regame = document.querySelector("button.btn-reGame");
      regame.click();
      await sleep(1000);
    }
    else{
      const opzioni = document.querySelectorAll("img.img-actions");
      opzioni[3].click();
      await sleep(600);
      const nwgame = document.querySelector("div.d-flex.align-items-center.justify-content-between.w-100.pt-2.divider-menu.pb-2");
      nwgame.click();
      await sleep(600);
      const invio = document.querySelector("button.btn.btn-sm");
      invio.click();
      await sleep(600);
      const close = document.querySelector("button.btn.btn-sm.bg-orange");
      close.click();
      await sleep(600);
      finitoparole=0;
    }
  }

}


main();
