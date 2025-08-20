
 // Config
 
const tmdbKey = 'YOUR_API_KEY_HERE';
const tmdbBaseUrl = 'https://api.themoviedb.org/3';


 // Utilities
 
const $ = (id) => document.getElementById(id);

const setLoading = (isLoading) => {
  const btn = $('playBtn');
  if (!btn) return;
  btn.disabled = isLoading;
  btn.textContent = isLoading ? 'Loading…' : "Let's Play!";
};


  //1) Fetch genres and return array of {id, name}
 
const getGenres = async () => {
  const endpoint = '/genre/movie/list';
  const params = `?api_key=${tmdbKey}`;
  const url = `${tmdbBaseUrl}${endpoint}${params}`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Genres failed: ${response.status}`);
    const data = await response.json();
    return data.genres ?? [];
  } catch (err) {
    console.error(err);
    return [];
  }
};


//  2) Fetch movies for selected genre.
//  First call gets total_pages, then fetch a random page (max 500),
//   then returns the results array (may be empty).
 
const getMovies = async () => {
  const selectedGenre = getSelectedGenre();
  if (!selectedGenre) return [];

  const endpoint = '/discover/movie';
  const baseParams = `?api_key=${tmdbKey}&with_genres=${selectedGenre}`;

  // First request to learn how many pages exist
  try {
    let url = `${tmdbBaseUrl}${endpoint}${baseParams}`;
    let response = await fetch(url);
    if (!response.ok) throw new Error(`Discover failed: ${response.status}`);
    let first = await response.json();

    const totalPages = Math.min(first.total_pages || 1, 500); // TMDB caps at 500
    const randomPage = totalPages > 1 ? Math.floor(Math.random() * totalPages) + 1 : 1;

    // If randomPage is 1, we already have results
    if (randomPage === 1) {
      return first.results ?? [];
    }

    // Otherwise fetch that random page
    url = `${tmdbBaseUrl}${endpoint}${baseParams}&page=${randomPage}`;
    response = await fetch(url);
    if (!response.ok) throw new Error(`Discover page failed: ${response.status}`);
    const data = await response.json();
    return data.results ?? [];
  } catch (err) {
    console.error(err);
    return [];
  }
};

  //3) Fetch detailed info for a given movie object (uses movie.id)
 
const getMovieInfo = async (movie) => {
  if (!movie || !movie.id) return null;

  const endpoint = `/movie/${movie.id}`;
  const params = `?api_key=${tmdbKey}`;
  const url = `${tmdbBaseUrl}${endpoint}${params}`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Movie details failed: ${response.status}`);
    const info = await response.json();
    return info;
  } catch (err) {
    console.error(err);
    return null;
  }
};


 // 4) Orchestrates: get movies → pick random → get details → display
 //Handles empty lists and disables the play button during work.


const showRandomMovie = async () => {
  setLoading(true);
  try {
    if (typeof clearCurrentMovie === 'function') clearCurrentMovie();

    const movies = await getMovies();
    if (!Array.isArray(movies) || movies.length === 0) {

      // Graceful handling if no results for the selected genre
     
      const div = $('movieText');
      if (div) {
        const p = document.createElement('p');
        p.textContent = 'No movies found for this genre right now. Try another one!';
        div.appendChild(p);
      }
      return;
    }

    const randomMovie = getRandomMovie(movies); // from helpers.js
    const info = await getMovieInfo(randomMovie);
    if (!info) {
      const div = $('movieText');
      if (div) {
        const p = document.createElement('p');
        p.textContent = 'Could not load movie details. Please try again.';
        div.appendChild(p);
      }
      return;
    }

    displayMovie(info); // from helpers.js
  } finally {
    setLoading(false);
  }
};


 // Bootstrapping
 
document.addEventListener('DOMContentLoaded', async () => {
  // Populate dropdown
  const genres = await getGenres();
  if (Array.isArray(genres) && genres.length && typeof populateGenreDropdown === 'function') {
    
    // Optional: clear then add a placeholder
    
    const select = $('genres');
    if (select) {
      select.innerHTML = '';
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = 'Choose a genre…';
      select.appendChild(placeholder);
    }
    populateGenreDropdown(genres);
  }

  // Wire Play button (single listener only)
  
  const playBtn = $('playBtn');
  if (playBtn) {
    playBtn.addEventListener('click', showRandomMovie);
  }
});
