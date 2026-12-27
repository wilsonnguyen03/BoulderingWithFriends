# BoulderingWithFriends
An mobile application that allows people to share their bouldering workouts and climbs with their friends and publically. 

# The Inspiration/ Problem  
The inspiration for this application came from another application that I have been using for a while which is Hevy. Hevy is a workout tracking application that allows you to log your workouts including which exercise you do and the weight and reps for it. It also allows you to see your friends workout when they log it aswell and allows you and your friends to motivate each other to push harder. I want to create this same system for bouldering where users can share their climbs with their friends and the public if they want. Each time they visit the climbing gym they can record the climbs they did and share it. I also want the app to be a place for users to share their expertise and connect to each other as the climbing community is very open and friendly. With each climb, there is not only a singular path to complete it. This allows for users to share how they climb that specific climb while others can offer their opinion through implemented comment sections. So I want the app to be able to share video clips and photos of climbs for users and have a chat system for users to connect. I see that alot of people choose to post their climbs on a separate instagram account they have and I figured this app would connect users easier. 

There are existing solutions such as instagram reels which is not specific to climbing, but other applications catered to bouldering are boardclimbs, climbai hold detector etc. Not reinventing the wheel here, just a project of personal interest and possible personal use. 

# ML aspects
As there have been previous work in this area, some trained models have been released to the public such as YOLO which is a UCSD project that is a model used for object detection. Possibly could fine tune it ourselves of train a model from scratch depending on available data. 
Would be good fun training a model or fine tuning one, but there is a need for ML models because the bouldering holds are irregular shape, and also I want to be able to model the person climbing as an extension. Would be good fun but this extension would definitely come from a pre-trained model, as training this would be impossible for us given data, and computational power. 

# Approach 
We will begin with just static work meaning photos, video ML components would come later. We would combine semantic segmentation and object detection to get the holds as this would be more comprehensive because a bouldering wall has a lot of holds and this way we can differentiate. Object detection are bboxes which isn't precise and can have alot of overlapping, And segmentation does not understand different holds if they are connected, we have to differentiate this because a wall with multiple climbs has  holds possible overlapping which would be identified as one. 

Initial core loop: Photo of a climbing wall -> model detects and segments all the holds and separates the holds be their colours -> user selects which climb they are doing through selecting colour -> the other holds are removed and replaced by background colour -> user saves their climb of which is shareable.

# Key Considerations
- Need fast computation for users to save and share mid climb
- If we have little data to train on, we have to fine tune a pre-trained model

# Explicit Non-goals
For the first App Store version:
- Wall scanning (planned for a later version)
- Comments, direct messages, private accounts with follow requests and notifications
- Route difficult grading/ prediction
- Video analysis

# Define Completion
Random person in the climbing is able to take a photo of a climb and save and share it. With success determined through segmentation quality, user of use, how fast the segmentation process/process until user can save and share.

# Open Decisions 
Dataset source : Can do self-labeled data from home gym but not sure if it would be sufficient, would have to look around online for public climbing hold datasets 
Platform : Web-app first or native mobile application. Probably would go with web-app first for ease of testing. 


This README will grow section by section as each part of the project is built — data collection, model architecture, training, serving, and the user study — with the reasoning for each decision documented alongside it.


# Repo layout

```
CLAUDE.md        shared rules for every session
decision.md      decision log (D001 onwards)
MODEL_SPEC.md    ML/app contract: model inputs, outputs, file format
ml/              ML workstream: dataset scripts, training, evaluation, export
  CLAUDE.md      ML workstream rules
  splits/        locked split manifests
  experiments/   experiment outputs
app/             Expo + React Native + TypeScript app
  CLAUDE.md      app workstream rules
  DESIGN.md      design direction
  references/    design references
backend/         backend schema and migrations (Supabase planned)
data/            datasets (git-ignored)
```
