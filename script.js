import {
    FilesetResolver,
    HandLandmarker,
    DrawingUtils
} from "@mediapipe/tasks-vision";

let handLandMarker
let drawingUtils
let prevoiusPoint

const video = document.getElementById("webcam")
const canvas = document.getElementById("output")
const canvasD = document.getElementById("draw")

const ctx = canvas.getContext("2d")
const ctxd = canvasD.getContext("2d")


async function initVision()  {
    const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm")

    handLandMarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
                modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"},
                runningMode: "VIDEO",
                numHands: 2,
                minHandDetectionConfidence: 0.3,
                minHandPresenceConfidence: 0.3,
                minTrackingConfidence: 0.5
    })
    
    drawingUtils = new DrawingUtils(ctx);
}


async function startCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video:  {
            width: 1280,
            height: 720
        }
    })
    

    video.srcObject = stream
    


    await video.play()

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    
    canvasD.width = video.videoWidth
    canvasD.height = video.videoHeight
    
} 

function distance(a, b) {
    return Math.sqrt(
        (a.x - b.x) ** 2 +
        (a.y - b.y) ** 2
    );
}


let prevP = []

function smoothLM(currP, i){
    const alpha = 1
    if(!prevP.length[i]){
        prevP.push( {
            x: currP[i].x,
            y: currP[i].y,
            z: currP[i].z
        })
        
    }
    const smoothed = {
        x: alpha * currP[i].x + (1 - alpha) * prevP[i].x,
        y: alpha * currP[i].y + (1 - alpha) * prevP[i].y,
        z: alpha * currP[i].z + (1 - alpha) * prevP[i].z
    }

    prevP[i] = smoothed
    return smoothed
}

function detectHand() {
    let lastVideoTime = -1
    if (video.currentTime === 0 || video.currentTime === lastVideoTime) {
        requestAnimationFrame(detectHand);
        return;
    }
    lastVideoTime = video.currentTime;


    let results = handLandMarker.detectForVideo(video, performance.now())
    let lms

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    if(results.landmarks.length > 0){
        
        for(const landmarks of results.landmarks){

            lms = landmarks.map((lm, i) => smoothLM(landmarks, i))

            drawingUtils.drawLandmarks(lms, { 
                    color: "#f938c6",
                    lineWidth: 2,
                    radius: 4})
            drawingUtils.drawConnectors(lms, HandLandmarker.HAND_CONNECTIONS,  
                {
                    color: "#f8f008",
                    lineWidth: 4
                })
        }
        // console.log(distance(results.landmarks[0][20], results.landmarks[0][12]))

        if(distance(results.landmarks[0][4], results.landmarks[0][12]) < 0.1 
        && distance(results.landmarks[0][8], results.landmarks[0][12]) >= 0.2 
        && distance(results.landmarks[0][16], results.landmarks[0][12]) >= 0.2
        && distance(results.landmarks[0][20], results.landmarks[0][12]) >= 0.2){
            console.log("same")
        }
        else{
            console.log("not same")
        }
        console.log(lms)

        //change drawind landmarks to smoothe ones
        const currentPoint = {
                x: results.landmarks[0][8].x * canvasD.width,
                y: results.landmarks[0][8].y * canvasD.height,
            }
        if(results.landmarks[0][12].y > results.landmarks[0][11].y){
            console.log("StoooooooooooooooooPPPPPPPPPP")
        
        if(prevoiusPoint){
            ctx.beginPath()

            ctxd.moveTo(prevoiusPoint.x, prevoiusPoint.y)
            ctxd.lineTo(currentPoint.x, currentPoint.y)
            ctxd.strokeStyle = "#f84aaf"
            ctxd.lineWidth = 5
            ctxd.lineCap = "round"
            ctxd.stroke()
        }
    }
        prevoiusPoint = currentPoint


    }else {
        console.log("No Hand Detected")
        prevoiusPoint = null
    }
    requestAnimationFrame(detectHand)

}


async function main() {
    try {
        await initVision()
        await startCamera()
        detectHand()
    } catch (error) {
        console.log(error.message)
    }
}

await main()