# Driving systems

A continuous route defines a bank of samples by distance. Game state tracks progress, lateral displacement, velocity, heading, slip and event score. Convert that local frame to world coordinates for car, track and scenery. Keep movement independent of camera settings. Swept track boundaries and analytic vehicle footprints avoid tunnelling.

Use Blender meshes for cars. Export named tyre pivots and paint materials. Share geometry across copies and use a coarse silhouette for distant vehicles. Batch static details and signs by material. Stream scenery around the camera and cap pixel density. Physical materials belong on the hero. A custom road shader carries lane paint and glints at grazing angles.

Capture pose and score samples on a fixed schedule. Personal ghosts use local storage for replay data separate from cloud state. Finish, pause and retry must release all outstanding time and input state.
