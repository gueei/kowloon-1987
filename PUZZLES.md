# Puzzle dependencies

This document contains solutions. It records the connections implemented in `work/src/story.js`. The physical objects and rooftop combination came from the brief. No separate puzzle state diagram was attached, so the other combinations, the use of keys and the route through the rooms are original.

## Path to the roof

In the diagram, solid lines carry an object or change the world. Dotted lines give the player information. Reading a clue is never a compulsory input. Where several solid lines enter a mechanism, all of those conditions are needed.

```mermaid
flowchart TD
  subgraph Stall["Noodle stall"]
    N["Neon shapes"] -.-> D["Drawer colours"]
    D --> C["Crank in square drive"]
    C --> U["Shutter raised"]
    T["Trowel under counter"] --> P["Dig in planter"]
    P --> A["Dragon in upper socket"]
    T --> W["Pry plaster"]
    W --> L["Lunar dials"]
    K["October calendar"] -.-> L
    B["Mark Six ticket"] -.-> M["Press four altar tiles"]
    M --> H["First lion rises"]
    H --> Y["Cabinet key"]
    Y --> F["Take cub and set on pedestal"]
    L --> S["Second lion rises"]
    F --> S
    S --> J["Phoenix in lower socket"]
    A --> G["Fold gate and ascend stairs"]
    J --> G
    U --> G
  end
  subgraph Surgery["Dental clinic"]
    G --> I["Medicine arrows"]
    Q["Four cage tags"] -.-> I
    I --> X["Clip dental film to viewer"]
    X --> R["Slide catches"]
    R --> E["Long key to right chest"]
    E --> Z["Matches"]
    E --> V["Chart"]
    V -.-> O["Six seal wheels on left chest"]
    G --> O
    O --> LD["Dragon lantern on left"]
    O --> LP["Phoenix lantern on right"]
    LD --> SH["Light offering and move shrine"]
    LP --> SH
    Z --> SH
  end
  subgraph Well["Incense room and light-well"]
    SH --> BU["Burner drawer and padlock key"]
    BU --> HT["Open hatch"]
    SH --> LL["Take and light hand lantern"]
    HT --> CL["Climb rope"]
    LL --> CL
    CL --> DO["Open rooftop door"]
    NUM["Plates from bottom to top"] -.-> DO
    DO --> END["Walk outside and watch 747"]
  end
```

## Physical controls

| Mechanism | Reading order | Player input |
| --- | --- | --- |
| Red drawer | Bowl, fish, leaf, coin | Blue, pink, green, gold |
| Altar | One dot through four dots | Blue, red, white, green |
| Moon dials | October 7, 15, 23, 30 | Full, last quarter, new, first quarter |
| Medicine drawer | Left to right along the cage rack | Left, up, down, right |
| Film viewer | Left to right, 1 at the bottom | 2, 4, 1, 3 |
| Left chest | Top row then bottom row | Fish, coin, knot / knot, fish, coin |
| Rooftop door | Bottom to top in the shaft | 3, 1, 4, 2 |

The altar uses four independent pressable tiles. The other six mechanisms have dedicated close-up controls. Incorrect tile input releases the four tiles. An incorrect rooftop entry clears the keypad. Other locks keep the selected wheel or slider values so the player can adjust them.

## State and return travel

The three branches at the gate can be worked on in parallel. The cub can be placed before or after solving the lunar dials. The left chest can be solved if the player already knows its arrangement. The right chest also holds the matches needed at the shrine.

There are fourteen collectable objects. A used object remains in the inventory history for inspection. The bag also records previously inspected fixtures and the four number plates. An interrupted climb restores the starting landing. The end screen allows a replay and continued exploration. The guard at the rope landing offers a return to the lower floor. The roof can be revisited through the open door.
