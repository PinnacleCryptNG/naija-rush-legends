/* Procedural Afrobeats loop and effects via Tone.js.
 * If the CDN fails, every method stays silent and the game keeps running.
 * Sound starts only after a user gesture calls unlock().
 */
(function () {
  'use strict';

  var BASE_GAIN = 0.42;
  var built = false;
  var broken = false;
  var wantMute = false;
  var musicOn = false;
  var trackIndex = 0;
  var mp3 = null;
  var mp3On = false;
  var TRACKS = [
    { name: 'Lagos Hype', bpm: 114 },
    { name: 'Highlife Classics', bpm: 104 },
    { name: 'Eko Night Cruise', bpm: 98 }
  ];
  var master = null;
  var sfxSynth = null;
  var sfxNoise = null;
  var buildPromise = null;

  function lib() {
    if (broken || window.__toneFailed) return null;
    if (typeof window.Tone === 'undefined' || !window.Tone) return null;
    return window.Tone;
  }

  function engine() {
    if (built && lib()) return 'tone';
    return 'silent';
  }

  function build() {
    var Tone = lib();
    if (!Tone || built) return;
    var kick = new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 4,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.04 },
      volume: -4
    });
    var clap = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.02 },
      volume: -12
    });
    var hatFilter = new Tone.Filter(6500, 'highpass');
    var hat = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 },
      volume: -18
    });
    var bass = new Tone.MonoSynth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.01, decay: 0.16, sustain: 0.15, release: 0.06 },
      filterEnvelope: {
        attack: 0.01,
        decay: 0.08,
        sustain: 0.2,
        release: 0.08,
        baseFrequency: 90,
        octaves: 2
      },
      volume: -14
    });
    var lead = new Tone.FMSynth({
      harmonicity: 2,
      modulationIndex: 1.1,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.005, decay: 0.12, sustain: 0, release: 0.04 },
      modulation: { type: 'triangle' },
      modulationEnvelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.04 },
      volume: -20
    });
    sfxSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.004, decay: 0.12, sustain: 0, release: 0.04 },
      volume: -8
    });
    sfxNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.02 },
      volume: -10
    });

    master = new Tone.Gain(wantMute ? 0 : BASE_GAIN).toDestination();
    kick.connect(master);
    clap.connect(master);
    hat.connect(hatFilter);
    hatFilter.connect(master);
    bass.connect(master);
    lead.connect(master);
    sfxSynth.connect(master);
    sfxNoise.connect(master);

    var kickP = [
      1, 0, 0, 1, 0, 1, 0, 0,
      1, 0, 0, 1, 0, 0, 1, 0,
      1, 0, 0, 1, 0, 1, 0, 0,
      1, 0, 1, 0, 0, 1, 0, 0
    ];
    var clapP = [
      0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 1, 0
    ];
    var hatP = [
      1, 0, 1, 0, 1, 0, 1, 0,
      1, 0, 1, 0, 1, 0, 1, 1,
      1, 0, 1, 0, 1, 0, 1, 0,
      0, 1, 1, 0, 1, 0, 1, 0
    ];
    var bassN = [
      'A1', null, null, 'C2', null, 'E1', null, null,
      'A1', null, null, 'G1', null, null, 'D2', null,
      'A1', null, null, 'C2', null, 'E1', null, null,
      'A1', null, 'G1', null, 'E1', null, 'D2', null
    ];
    var leadN = [
      null, null, null, null, null, null, null, null,
      null, 'E4', null, 'G4', 'A4', null, 'G4', null,
      null, null, null, null, null, null, null, null,
      null, 'D4', 'E4', null, 'G4', null, 'E4', null
    ];

    var steps = [];
    for (var s = 0; s < 32; s++) steps.push(s);
    var seq = new Tone.Sequence(function (time, step) {
      try {
        if (wantMute) return;
        if (kickP[step]) kick.triggerAttackRelease('C1', '8n', time, 0.9);
        if (clapP[step]) clap.triggerAttackRelease('16n', time, 0.4);
        if (hatP[step]) hat.triggerAttackRelease('32n', time, 0.25);
        if (bassN[step]) bass.triggerAttackRelease(bassN[step], '8n', time, 0.7);
        if (leadN[step] && (trackIndex !== 2 || step % 2 === 0)) lead.triggerAttackRelease(leadN[step], '16n', time, trackIndex === 1 ? 0.22 : 0.35);
      } catch (err) { /* a bad buffer should not stop the run */ }
    }, steps, '8n');

    Tone.Transport.bpm.value = TRACKS[0].bpm;
    seq.start(0);
    built = true;
  }

  function unlock() {
    var Tone = lib();
    if (!Tone) return Promise.resolve(false);
    var started;
    try {
      started = Tone.start();
    } catch (err) {
      broken = true;
      return Promise.resolve(false);
    }
    if (!buildPromise) {
      buildPromise = Promise.resolve(started).then(function () {
        try {
          build();
          return true;
        } catch (err) {
          broken = true;
          return false;
        }
      }).catch(function () {
        broken = true;
        return false;
      });
    }
    return buildPromise;
  }

  function startMusic() {
    if (wantMute) return;
    if (mp3On && mp3) {
      mp3.play().catch(function () {});
      musicOn = true;
      return;
    }
    var Tone = lib();
    if (!Tone || !built || musicOn) return;
    try {
      Tone.Transport.bpm.value = TRACKS[trackIndex].bpm;
      Tone.Transport.start();
      musicOn = true;
    } catch (err) {
      musicOn = false;
    }
  }

  function stopMusic() {
    if (mp3) mp3.pause();
    var Tone = lib();
    if (Tone && musicOn) {
      try { Tone.Transport.pause(); } catch (err) { /* keep going */ }
    }
    musicOn = false;
  }

  function setMuted(muted) {
    wantMute = !!muted;
    if (master) {
      try { master.gain.value = wantMute ? 0 : BASE_GAIN; } catch (err) { /* ignore */ }
    }
    if (mp3) mp3.muted = wantMute;
    if (wantMute) stopMusic();
  }

  function trackName() {
    return mp3On ? 'Your MP3' : TRACKS[trackIndex].name;
  }

  function nextTrack(dir) {
    if (mp3On && mp3) {
      mp3.pause();
      mp3On = false;
    }
    trackIndex = (trackIndex + (dir || 1) + TRACKS.length) % TRACKS.length;
    var Tone = lib();
    if (Tone && built) Tone.Transport.bpm.value = TRACKS[trackIndex].bpm;
    if (!wantMute) startMusic();
    return trackName();
  }

  function useFile(file) {
    if (!file) return trackName();
    if (mp3) mp3.pause();
    mp3 = new Audio(URL.createObjectURL(file));
    mp3.loop = true;
    mp3On = true;
    var Tone = lib();
    if (Tone && musicOn) {
      try { Tone.Transport.pause(); } catch (err) { /* ignore */ }
    }
    musicOn = false;
    if (!wantMute) startMusic();
    return trackName();
  }

  function isMuted() {
    return wantMute;
  }

  function poke() {
    var Tone = lib();
    if (!Tone || !Tone.context) return;
    if (Tone.context.state === 'suspended') {
      Tone.context.resume().catch(function () {});
    }
  }

  function blip(note, dur, when) {
    if (!sfxSynth || wantMute) return;
    try { sfxSynth.triggerAttackRelease(note, dur || '16n', when); } catch (err) { /* ignore */ }
  }

  function noise(dur) {
    if (!sfxNoise || wantMute) return;
    try { sfxNoise.triggerAttackRelease(dur || '16n'); } catch (err) { /* ignore */ }
  }

  function play(name) {
    if (!built || wantMute || !lib()) return;
    var Tone = lib();
    var now = Tone.now();
    if (name === 'jump') blip('E5', '32n');
    else if (name === 'slide') noise('16n');
    else if (name === 'lane') blip('G4', '64n');
    else if (name === 'coin') {
      blip('G5', '32n', now);
      blip('B5', '32n', now + 0.06);
    } else if (name === 'jollof') {
      blip('C5', '32n', now);
      blip('E5', '32n', now + 0.07);
      blip('G5', '16n', now + 0.14);
    } else if (name === 'hit') {
      noise('8n');
      blip('C2', '8n');
    } else if (name === 'shield' || name === 'power') {
      blip('C5', '32n', now);
      blip('G5', '16n', now + 0.08);
    } else if (name === 'over') {
      blip('E4', '16n', now);
      blip('C4', '16n', now + 0.12);
      blip('A3', '8n', now + 0.24);
    } else if (name === 'click') {
      blip('A5', '64n');
    }
  }

  window.NLR = window.NLR || {};
  window.NLR.audio = {
    unlock: unlock,
    poke: poke,
    startMusic: startMusic,
    stopMusic: stopMusic,
    setMuted: setMuted,
    isMuted: isMuted,
    play: play,
    engine: engine,
    nextTrack: nextTrack,
    trackName: trackName,
    useFile: useFile
  };
})();
