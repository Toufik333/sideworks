const {getJson} = require('serpapi')



getJson({
    engine: "google_short_videos",
    q: "cat",
    api_key: ""
},(json) => {
    console.log(json)
})