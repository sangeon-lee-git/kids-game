'use strict';

// Shared stage for the eight action games.
const BattleStage = `
<section
        id="arena"
        class="arena"
        aria-label="선택한 히어로와 구름 친구의 마법 대전"
      >
        <div class="world" aria-hidden="true">
          <div class="world-hills"></div>
          <div class="world-trees">
            <i class="world-tree"></i><i class="world-tree"></i
            ><i class="world-tree"></i><i class="world-tree"></i>
          </div>
          <div class="world-floor"></div>
          <i class="world-orb" style="--orb-x: 24%; --orb-y: 39%"></i
          ><i class="world-orb" style="--orb-x: 70%; --orb-y: 44%"></i
          ><i class="world-orb" style="--orb-x: 51%; --orb-y: 62%"></i>
          <div class="world-front"></div>
        </div>
        <div class="sun"></div>
        <div class="cloud"></div>
        <div class="cloud second"></div>
        <div class="hud">
          <div class="fighter-info">
            <div class="name">
              <span id="heroName">정원이</span>
              <span aria-hidden="true">★</span>
            </div>
            <div class="meter">
              <div class="fill" style="width: 100%"></div>
            </div>
            <div class="meter-note">용기 가득! 틀려도 괜찮아</div>
          </div>
          <div class="versus">VS</div>
          <div class="fighter-info right">
            <div class="name">구름이 <span aria-hidden="true">☁</span></div>
            <div
              class="meter"
              role="progressbar"
              aria-label="남은 구름 에너지"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="100"
              id="rivalMeter"
            >
              <div class="fill" id="rivalFill" style="width: 100%"></div>
            </div>
            <div class="meter-note" id="energyNote">구름 에너지 5 / 5</div>
          </div>
        </div>
        <div class="bubble" id="bubble">함께 마법을 연습하자!</div>
        <div class="platform left"></div>
        <div class="platform right"></div>
        <div class="fighter hero" id="hero" aria-hidden="true">
          <img class="hero-sprite" id="heroSprite" alt="" />
        </div>
        <div class="fighter rival" id="rival" aria-hidden="true">
          <svg viewBox="0 0 190 200">
            <path
              d="M37 128Q8 119 21 94q-8-32 25-36 6-38 39-25 24-29 45 4 34-3 32 32 32 15 14 42 6 32-29 34-18 28-46 10-32 15-43-10z"
              fill="#c3b9eb"
              stroke="#4b4866"
              stroke-width="4"
            />
            <path
              d="M46 142l-9 29 30-12M132 147l17 23-3-34"
              fill="#afa2db"
              stroke="#4b4866"
              stroke-width="4"
            />
            <ellipse cx="72" cy="91" rx="5" ry="7" fill="#4b4866" />
            <ellipse cx="121" cy="91" rx="5" ry="7" fill="#4b4866" />
            <path
              d="M87 108q10 12 20 0"
              fill="none"
              stroke="#4b4866"
              stroke-width="4"
              stroke-linecap="round"
            />
            <ellipse cx="57" cy="105" rx="12" ry="6" fill="#e6a3bf" />
            <ellipse cx="138" cy="105" rx="12" ry="6" fill="#e6a3bf" />
            <path
              d="M83 30l11-17 11 17"
              fill="#ffd88a"
              stroke="#4b4866"
              stroke-width="3"
            />
            <path
              d="M40 125q-22 9-17 22M151 124q24 6 20 19"
              fill="none"
              stroke="#4b4866"
              stroke-width="8"
              stroke-linecap="round"
            />
          </svg>
        </div>
        <div class="slash" id="slash" aria-hidden="true"></div>
        <div class="impact" id="impact" aria-hidden="true">
          <span id="impactText">팡!</span>
        </div>
        <div class="shield" id="shield" aria-hidden="true">✧</div>
        <div class="counter-shot" id="counterShot" aria-hidden="true"></div>
        <div class="combat-label" id="combatLabel" aria-hidden="true"></div>
        <div class="combo" id="combo" aria-label="성공한 마법 횟수">
          ★ 0 HIT
        </div>
        <div class="energy" id="energy" aria-hidden="true">✦</div>
        <div class="arena-tag">✦ 반짝반짝 마법 연습장 ✦</div>
      </section>
`;
