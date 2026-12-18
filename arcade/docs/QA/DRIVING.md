# Driving log

## Handling 01

The fixed-rate controller in tests/drive.ts compares the same input logic across 30, 60 and 120 Hz screens. One second has 60 ticks and each tick integrates two force samples. The 500 ms handbrake test rotates into a drift and 300 ms of opposite steering with 420 ms of release recovers. A following 1.6 s of lock scrapes a rail. Holding the opposite direction again clears it in 700 ms.

At first a silent assist completed 4,835 m in 98.05 s. A hidden steer-count condition forced a loss. We removed that condition, increased the need to carry a line and added visible radio gates. With the first gate layout the unsteered Arc still caught three by chance. Moving the line to the apex produced zero automatic catches across all three chassis. The sliding reference driver earned 8/8 and completed the course in 85.5 s on the Arc. Digital steering finished in 92.1 s. Re-run the driver after each pass. These are simulations. Human time and enjoyment are unmeasured.
