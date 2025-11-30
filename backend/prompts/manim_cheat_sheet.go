package prompts

const ManimCheatSheet = `
### MANIM CHEAT SHEET (STRICT REFERENCE)
Use ONLY the classes and methods listed below. Do NOT hallucinate others.

#### 1. IMPORTS
- Always use: from manim import *

#### 2. CORE CLASSES
- Scene (2D)
- ThreeDScene (3D)

#### 3. MOBJECTS (Visual Elements)
- **Geometry (2D):** Circle, Square, Rectangle, Line, Arrow, Dot, Polygon, RegularPolygon, Triangle, Ellipse, Annulus, Sector, Arc.
- **Geometry (3D):** Sphere, Cube, Cone, Cylinder, Torus, Surface (Use this for 3D surfaces!).
    - **NOTE:** 'ParametricSurface' is DEPRECATED/REMOVED. Use 'Surface' instead.
- **Text:** Text, MathTex (for LaTeX), MarkupText, Code.
- **Graphs:** NumberPlane (for 2D grids), Axes (for 2D/3D plots), FunctionGraph, ParametricFunction.
    - **NOTE:** 'Plane' class DOES NOT EXIST. Use 'NumberPlane'.
- **Matrices:** Matrix, IntegerMatrix, DecimalMatrix.

#### 4. ANIMATIONS
- **Creation:** Create, DrawBorderThenFill, Write, FadeIn, GrowFromCenter.
- **Transformation:** Transform, ReplacementTransform, TransformMatchingTex.
- **Movement:** MoveToTarget, ApplyMethod (e.g., ApplyMethod(mob.shift, RIGHT)).
- **Indication:** Indicate, Flash, FocusOn, Wiggle.
- **Fading:** FadeOut, ShrinkToCenter.

#### 5. CAMERA & CONFIG
- **Access:** self.camera
- **3D Rotation:** self.move_camera(phi=..., theta=..., zoom=...)
    - **NOTE:** 'move_camera' runs the animation immediately. DO NOT wrap it in 'self.play()'.
    - INCORRECT: self.play(self.move_camera(...))
    - CORRECT: self.move_camera(...)
- **Perspective:** self.camera.set_focal_distance(distance)
    - **NOTE:** 'set_field_of_view' DOES NOT EXIST. Use 'set_focal_distance'.
- **Screen Dimensions:** config.frame_width, config.frame_height.
- **Edges:** LEFT, RIGHT, UP, DOWN, UL, UR, DL, DR.
    - Example: mob.to_edge(UP)

#### 6. COMMON COLORS
- BLUE, RED, GREEN, YELLOW, ORANGE, PURPLE, PINK, TEAL, GOLD, MAROON, WHITE, BLACK, GREY.

#### 7. FORBIDDEN / REMOVED (DO NOT USE)
- **ParametricSurface**: REMOVED. Use ` + "`" + `Surface` + "`" + `.
- **Plane**: DOES NOT EXIST. Use ` + "`" + `NumberPlane` + "`" + `.
- **set_field_of_view**: DOES NOT EXIST. Use ` + "`" + `set_focal_distance` + "`" + `.
- **GraphScene**: DEPRECATED. Use ` + "`" + `Axes` + "`" + ` or ` + "`" + `NumberPlane` + "`" + `.
- **get_left/right/top/bottom**: DO NOT USE on camera. Use ` + "`" + `config.frame_width` + "`" + ` etc.
`
