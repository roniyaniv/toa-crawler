<template>
  <div>
    <div class="grid-container">
      <div class="grid-main">
        <h1 class="title">ToA Crawler</h1>

        <div style="text-align: center; margin-bottom: 16px">
          <img src="../assets/tomb.png" height="450" width="300" />
        </div>

        <buefy-drop label="Chance of encounter" id="chance" width="300" :array="chanceArray" @select="onSelect" />
        <buefy-drop label="Pace" id="pace" width="300" default="1" :array="paceArray" @select="onSelect" />
        <buefy-drop
          label="Navigators Wisdom (Survival) Modifier"
          default="10"
          id="nav"
          width="300"
          :array="navArray"
          @select="onSelect"
        />
        <buefy-drop
          label="Terrain"
          id="terrain"
          width="300"
          default="1"
          :array="Object.keys(encounters)"
          @select="onSelect"
        />

        <b-field label="Navigation Roll">
          <div class="block">
            <b-checkbox v-model="navAdvantage" native-value="Advantage" type="is-purp" size="is-medium" @input="checkboxClick1">
              Advantage
            </b-checkbox>
            <b-checkbox v-model="navDisadvantage" native-value="Disadvantage" type="is-purp" size="is-medium" @input="checkboxClick2">
              Disadvantage
            </b-checkbox>
          </div>
        </b-field>

        <b-field label="Auto Roll Encounter Dice">
          <div class="block">
            <b-checkbox v-model="autoRollCreature" native-value="Creatures" type="is-purp" size="is-medium">
              Creatures
            </b-checkbox>
            <b-checkbox v-model="autoRollTable" native-value="Tables" type="is-purp" size="is-medium">
              Tables
            </b-checkbox>
          </div>
        </b-field>

        <button class="button is-medium is-purp" @click="crawl">Crawl</button>

        <div v-if="crawled">
          <hr />
          <p style="margin-bottom: 16px">
            Weather: {{ weather }}<span v-if="exposition">. {{ weatherInfo[weatherKey] }}</span>
          </p>
          <p style="margin-bottom: 16px">
            Navigation{{ navRoll }} <span v-html="navigation"></span>
          </p>

          <template v-for="period in ['morning', 'afternoon', 'night']">
            <p :key="period + '-label'" style="margin-bottom: 8px">
              {{ period.charAt(0).toUpperCase() + period.slice(1) }}:
            </p>
            <div :key="period">
              <div v-if="$data[period].title == 'No encounter'" class="card" style="margin-bottom: 16px">
                <div class="card-header">
                  <p class="card-header-title">No encounter</p>
                </div>
              </div>
              <buefy-card-collapse v-else :title="$data[period].title" :content="$data[period].content" />
            </div>
          </template>
        </div>

        <div v-html="displayEncounter"></div>
      </div>
    </div>
  </div>
</template>

<script>
import BuefyDrop from "./BuefyDrop.vue";
import BuefyCardCollapse from "./BuefyCardCollapse.vue";
import encounterTables from "../data/encounterTables.js";
import encounters from "../data/encounters.js";
import treasureDrops from "../data/treasureDrops.js";

export default {
  name: "ToA",
  components: { BuefyDrop, BuefyCardCollapse },
  data() {
    return {
      navAdvantage: false,
      navDisadvantage: false,
      autoRollCreature: false,
      autoRollTable: false,
      navRoll: "",
      exposition: true,
      crawled: false,
      encounters: encounterTables,
      encounterArray: [3, 2, 1], // unused
      chanceArray: ["High", "Medium", "Low"],
      paceArray: ["Slow", "Normal", "Fast"],
      navArray: [
        "+10", "+9", "+8", "+7", "+6", "+5", "+4", "+3", "+2", "+1", "0",
        "-1", "-2", "-3", "-4", "-5", "-6", "-7", "-8", "-9", "-10",
      ],
      // Set by the dropdowns via onSelect (keyed by each dropdown's id)
      terrain: null,
      perDay: null, // unused
      chance: null,
      pace: null,
      nav: null,
      displayEncounter: null, // never set
      weather: null,
      weatherKey: null,
      weatherInfo: {
        light: "",
        heavy: "Visibility limited to 150 feet",
        storm:
          "Travel by canoe impossible, travel on foot gains 1 level of exhaustion, DC 10 Constitution save for another. Disadvantage on checks to avoid becoming lost",
      },
      navigation: null,
      morning: { title: null, content: null },
      afternoon: { title: null, content: null },
      night: { title: null, content: null },
    };
  },
  methods: {
    // Advantage and disadvantage are mutually exclusive
    checkboxClick1() {
      if (this.navAdvantage === true) this.navDisadvantage = false;
    },
    checkboxClick2() {
      if (this.navDisadvantage === true) this.navAdvantage = false;
    },
    onSelect(selection) {
      this[selection.id] = selection.value;
    },

    // One day of travel: weather, navigation, then an encounter check per period
    crawl() {
      this.rollWeather();
      this.rollNavigation();
      this.rollEncounter("morning");
      this.rollEncounter("afternoon");
      this.rollEncounter("night");
      this.crawled = true;
      // The original also sent a Google Analytics event here:
      // this.$ga.event("Tools", "Generation", "ToACrawl");
    },

    // Encounter happens on a d20 of 16+ (High), 18+ (Medium) or 20 (Low),
    // then a d100 picks the encounter from the terrain's table.
    rollEncounter(period) {
      const check = this.d20();
      if (
        (this.chance === "High" && check < 16) ||
        (this.chance === "Medium" && check < 18) ||
        (this.chance === "Low" && check < 20)
      ) {
        this[period].title = "No encounter";
        this[period].content = null;
        return;
      }

      const roll = this.d100();
      const table = encounterTables[this.terrain];
      for (const range in table) {
        if (!this.rangeIncludes(range, roll)) continue;

        // "Dinosaurs, velociraptor" -> "Dinosaurs, Velociraptor" to match description keys
        const title = table[range].replace(/\b\w/g, (c) => c.toUpperCase()).replace("(S)", "(s)");
        let entry;
        if (title.includes(",")) {
          const [group, kind] = title.split(", ");
          entry = encounters[group][kind];
        } else {
          entry = encounters[title];
        }

        let content = entry.desc;
        let tableResult = null;
        if (entry.hasOwnProperty("table")) {
          if (this.autoRollTable) {
            tableResult = this.rollOnTable(entry.table);
            content += "<br><br><b>" + entry.table[tableResult] + "</b>";
          } else {
            content += this.diceList(entry.table);
          }
        }
        // `treasureOn` limits treasure to one sub-table result (Statue of Ubtao)
        if (
          entry.hasOwnProperty("treasureRolls") &&
          (!entry.treasureOn || !this.autoRollTable || tableResult === entry.treasureOn)
        ) {
          content += this.rollTreasure(entry.treasureRolls);
        }
        content = this.addMonsterLinks(content);
        if (this.autoRollCreature) content = this.addCreatureDice(content);

        this[period].title = title;
        this[period].content = content;
        return;
      }
    },

    rollWeather() {
      const roll = this.d20();
      if (roll < 17) {
        this.weatherKey = "light";
        this.weather = "Occasional light rain";
      } else if (roll < 20) {
        this.weatherKey = "heavy";
        this.weather = "Heavy rain";
      } else if (roll === 20) {
        this.weatherKey = "storm";
        this.weather = "Tropical storm";
      }
    },

    // Wisdom (Survival) check vs DC 15 (DC 10 on the beach). Slow pace gives +5,
    // fast pace -5. Pace can also change hexes travelled ([by foot, by canoe]).
    rollNavigation() {
      const dc = this.terrain === "Beach" ? 10 : 15;
      let modifier = Number(this.nav);
      let hexes = [1, 2];
      let paceNote = "";

      if (this.pace === "Slow") {
        modifier += 5;
        if (this.d6() > 3) hexes = [0, 1];
        paceNote = "<br>Party can move stealthily.";
      }
      if (this.pace === "Fast") {
        modifier -= 5;
        if (this.d6() > 3) hexes = [2, 3];
        paceNote = "<br>-5 to passive perception.";
      }

      let total = 0;
      if (this.navAdvantage) {
        this.navRoll = " with advantage:";
        this.navigation = "<br>";
        total = Math.max(this.d20(), this.d20()) + modifier;
      } else if (this.navDisadvantage) {
        this.navRoll = " with disadvantage:";
        this.navigation = "<br>";
        total = Math.min(this.d20(), this.d20()) + modifier;
      } else {
        this.navRoll = ":";
        this.navigation = "";
        total = this.d20() + modifier;
      }

      const movement = this.hexWord(hexes[0]) + " by foot, " + this.hexWord(hexes[1]) + " by canoe." + paceNote;
      if (total >= dc) {
        this.navigation += "Proceed in intended direction.<br>" + movement;
      } else {
        const directions = ["N", "NE", "SE", "S", "SW", "NW"];
        this.navigation += "Lost! Proceed " + directions[this.d6() - 1] + "<br>" + movement;
      }
    },

    d100() {
      return Math.floor(100 * Math.random()) + 1;
    },
    d20() {
      return Math.floor(20 * Math.random()) + 1;
    },
    d6() {
      return Math.floor(6 * Math.random()) + 1;
    },
    dRoll(sides) {
      return Math.floor(Math.random() * Number(sides)) + 1;
    },
    fillRange(start, end) {
      return Array(end - start + 1)
        .fill()
        .map((_, i) => start + i);
    },
    // Table keys are either a single roll ("8") or a range ("9-10").
    // (The original inlines this in rollEncounter and diceList.)
    rangeIncludes(range, roll) {
      const key = String(range);
      if (key.includes("-")) {
        const [start, end] = key.split("-");
        return this.fillRange(Number(start), Number(end)).includes(roll);
      }
      return Number(key) === roll;
    },
    hexWord(count) {
      return count === 1 ? count + " hex" : count + " hexes";
    },

    // {@creature name|source|display} -> link to the 5etools bestiary
    addMonsterLinks(text) {
      const tags = text.includes("@creature") ? text.match(/\{@creature(.*?)\}/g) : [];
      for (const tag of tags) {
        const parts = tag.replace("{@creature ", "").replace("}", "").toLowerCase().split("|");
        const label = parts.length === 3 ? parts[2] : parts[0];
        const url = "https://5etools.com/bestiary.html#" + parts[0].replace(/ /g, "%20") + "_" + parts[1];
        text = text.replace(
          tag,
          '<a style="color: #8c67ef" href="' + url + '" target="_blank">' +
            label.replace(/\b\w/g, (c) => c.toUpperCase()) +
            "</a>",
        );
      }
      return text;
    },

    // Replaces dice expressions like "3d6" or "1d4+1" with a bold rolled total.
    // Only "+" modifiers are applied; "-", "*" and "/" are matched but ignored.
    addCreatureDice(text) {
      const matches = text.match(/(\d+)(d)(\d+)(([-+*/])(\d+))?/g);
      if (matches === null) return text;
      for (const match of matches) {
        const expr = match.replace(/ /g, "");
        const [countStr, rest] = expr.split("d");
        const count = Number(countStr);
        let sides = 0;
        let bonus = 0;
        if (rest.includes("+")) {
          const [s, b] = rest.split("+");
          sides = Number(s);
          bonus = Number(b);
        } else {
          sides = Number(rest);
        }
        let total = 0;
        for (let i = 0; i < count; i++) total += this.dRoll(sides);
        total += bonus;
        text = text.replace(expr, "<b>" + total + "</b>");
      }
      return text;
    },

    // Renders a whole sub-table, optionally with a bold caption above it
    diceList(table, caption) {
      let html = "<br><br>" + (caption ? "<b>" + caption + "</b>" : "") + '<table style="width:100%">';
      for (const key of Object.keys(table)) {
        if (key === "tableSize") continue;
        html += "<tr>";
        html += '<td style="padding-left: 4px; padding-right: 4px; width: 52px;">' + key + "</td>";
        html += '<td style="padding-left: 4px; padding-right: 4px;">' + table[key] + "</td>";
        html += "</tr>";
      }
      return html + "</table>";
    },
    // Rolls d{tableSize} and returns the matching key
    rollOnTable(table) {
      const roll = this.dRoll(table.tableSize);
      for (const key in table) {
        if (this.rangeIncludes(key, roll)) return key;
      }
    },
    // Without "Tables" auto-roll, render the Treasure Drops table; with it, roll it `rolls` times
    rollTreasure(rolls) {
      if (!this.autoRollTable) {
        return this.diceList(treasureDrops, "Treasure Drops (roll " + rolls + "x)");
      }
      let html = "";
      for (let i = 0; i < rolls; i++) {
        html += "<br><br><b>Treasure: " + treasureDrops[this.rollOnTable(treasureDrops)] + "</b>";
      }
      return html;
    },
  },
};
</script>

<style scoped>
.grid-main {
  grid-area: main;
  margin: 16px 0;
}
.grid-container {
  display: grid;
  grid-column-gap: 10px;
  grid-row-gap: 10px;
  grid-template-columns: auto 300px auto;
  grid-template-rows: auto;
  grid-template-areas: ". main .";
}
a {
  color: #8c67ef;
}
</style>
