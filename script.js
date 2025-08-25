let currentSong = new Audio();
let currentPlayingLi = null;
let songs = [];
let currFolder;

// Convert seconds → MM:SS
function secondsToMinutesSeconds(seconds) {
    if (isNaN(seconds) || seconds < 0) return "00:00";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

// Load songs
async function getSongs(folder) {
    currFolder = folder;
    let a = await fetch(`/${folder}/`);
    let response = await a.text();

    let div = document.createElement("div");
    div.innerHTML = response;
    let as = div.getElementsByTagName("a");

    songs = [];
    for (let element of as) {
        if (element.href.endsWith(".mp3")) {
            songs.push(decodeURI(element.href.split(`/${folder}/`)[1]));
        }
    }

    let songUL = document.querySelector(".songList ul");
    songUL.innerHTML = "";
    for (const song of songs) {
        songUL.innerHTML += `<li>
            <img class="invert" width="34" src="img/music.svg" alt="">
            <div class="info"><div>${song}</div></div>
            <div class="playnow">
                <span>Play Now</span>
                <img class="invert" src="img/play.svg" alt="">
            </div>
        </li>`;
    }

    Array.from(document.querySelectorAll(".songList li")).forEach(li => {
        li.addEventListener("click", () => {
            let songName = li.querySelector(".info div").innerText.trim();
            if (currentPlayingLi === li && !currentSong.paused) {
                currentSong.pause();
                li.querySelector(".playnow img").src = "img/play.svg";
                play.src = "img/play.svg";
            } else {
                playMusic(songName, li);
            }
        });
    });

    return songs;
}

// Play a song
const playMusic = (track, liElement = null, pause = false) => {
    currentSong.src = `/${currFolder}/` + track;

    if (!pause) {
        currentSong.play();
        play.src = "img/pause.svg"; 
    } else {
        play.src = "img/play.svg";  
    }

    document.querySelectorAll(".songList li").forEach(li => {
        li.classList.remove("active");
        li.querySelector(".playnow img").src = "img/play.svg";
    });

    if (liElement) {
        liElement.classList.add("active");
        liElement.querySelector(".playnow img").src = "img/pause.svg";
        currentPlayingLi = liElement; 
    } else {
        let allLis = document.querySelectorAll(".songList li");
        allLis.forEach(li => {
            let songName = li.querySelector(".info div").innerText.trim();
            if (songName === decodeURI(track)) {
                li.classList.add("active");
                li.querySelector(".playnow img").src = "img/pause.svg";
                currentPlayingLi = li;
            }
        });
    }

    document.querySelector(".songinfo").innerHTML = track;
    document.querySelector(".songtime").innerHTML = "00:00 / 00:00";
};

// Display albums dynamically
async function displayAlbums() {
    let res = await fetch(`/songs/`);
    let htmlText = await res.text();
    let div = document.createElement("div");
    div.innerHTML = htmlText;

    let anchors = Array.from(div.getElementsByTagName("a"));
    let cardContainer = document.querySelector(".cardContainer");

    // Extract correct folder names from href
    let folders = anchors
        .map(a => {
            let parts = a.getAttribute("href").split("/").filter(Boolean); 
            return parts[parts.length - 1]; 
        })
        .filter(name => name !== "" && name !== "..");

    // Create album cards
    let albumCards = await Promise.all(folders.map(async folder => {
        try {
            let infoRes = await fetch(`/songs/${folder}/info.json`);
            let info = await infoRes.json();

            return `
                <div data-folder="${folder}" class="card">
                    <div class="play">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                            xmlns="http://www.w3.org/2000/svg">
                            <path d="M5 20V4L19 12L5 20Z" stroke="#fff" fill="#000" stroke-width="1.5"
                                stroke-linejoin="round" />
                        </svg>
                    </div>
                    <img src="/songs/${folder}/cover.jpg" alt="Cover">
                    <h2>${info.title}</h2>
                    <p>${info.description}</p>
                </div>`;
        } catch (err) {
            console.warn(`⚠️ Missing info.json or cover.jpg in /songs/${folder}`);
            return "";
        }
    }));

    // Render cards
    cardContainer.innerHTML = albumCards.join("");

    // Card click → load + play songs
    cardContainer.addEventListener("click", async (e) => {
        let card = e.target.closest(".card");
        if (!card) return;

        let folder = card.dataset.folder;
        songs = await getSongs(`songs/${folder}`);
        if (songs.length > 0) {
            playMusic(songs[0], null, true);
        }
    });
}



// Main
async function main() {
    await getSongs("songs/ncs");
    if (songs.length > 0) playMusic(songs[0], null, true);

    play.addEventListener("click", () => {
        if (currentSong.paused) {
            currentSong.play();
            play.src = "img/pause.svg"; 
            if (currentPlayingLi) currentPlayingLi.querySelector(".playnow img").src = "img/pause.svg";
        } else {
            currentSong.pause();
            play.src = "img/play.svg";  
            if (currentPlayingLi) currentPlayingLi.querySelector(".playnow img").src = "img/play.svg";
        }
    });

    currentSong.addEventListener("timeupdate", () => {
        document.querySelector(".songtime").innerHTML =
            `${secondsToMinutesSeconds(currentSong.currentTime)} / ${secondsToMinutesSeconds(currentSong.duration)}`;
        document.querySelector(".circle").style.left =
            (currentSong.currentTime / currentSong.duration) * 100 + "%";
    });

    document.querySelector(".seekbar").addEventListener("click", e => {
        let percent = (e.offsetX / e.target.getBoundingClientRect().width) * 100;
        document.querySelector(".circle").style.left = percent + "%";
        currentSong.currentTime = (currentSong.duration * percent) / 100;
    });

    document.querySelector(".hamburger").addEventListener("click", () => {
        document.querySelector(".left").style.left = "0";
    });

    document.querySelector(".close").addEventListener("click", () => {
        document.querySelector(".left").style.left = "-120%";
    });

    previous.addEventListener("click", () => {
        currentSong.pause();
        let currentName = decodeURI(currentSong.src.split("/").pop());
        let index = songs.indexOf(currentName);
        if ((index - 1) >= 0) playMusic(songs[index - 1]);
    });

    next.addEventListener("click", () => {
        currentSong.pause();
        let currentName = decodeURI(currentSong.src.split("/").pop());
        let index = songs.indexOf(currentName);
        if ((index + 1) < songs.length) playMusic(songs[index + 1]);
    });

    document.querySelector(".range input").addEventListener("change", (e) => {
        currentSong.volume = parseInt(e.target.value) / 100;
        document.querySelector(".volume>img").src = currentSong.volume > 0 ? "img/volume.svg" : "img/mute.svg";
    });

    document.querySelector(".volume>img").addEventListener("click", e => { 
        if(e.target.src.includes("volume.svg")){
            e.target.src = "img/mute.svg";
            currentSong.volume = 0;
            document.querySelector(".range input").value = 0;
        } else {
            e.target.src = "img/volume.svg";
            currentSong.volume = .10;
            document.querySelector(".range input").value = 10;
        }
    });

    displayAlbums();
}

main();
