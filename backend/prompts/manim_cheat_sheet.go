package prompts

// ManimReference contains a condensed but comprehensive reference manual based on the official Manim documentation.
const ManimReference = `
# Manim Reference Manual (v0.19.1)

## 1. Mobjects (Mathematical Objects)

### Geometry
- **Basic**: Arc, Circle, Dot, Ellipse, Line, Arrow, Polygon, Rectangle, Square, Triangle, RegularPolygon, Star
- **Advanced**: Annulus, Sector, ArcBetweenPoints, TangentLine, Brace, BraceLabel
- **Boolean Ops**: Union, Intersection, Difference, Exclusion (e.g., Union(circle, square))

### Text & Tex
- **Text**: Text("Hello World", font="Arial", font_size=48, color=WHITE)
- **Tex**: Tex("LaTeX code", color=BLUE)
- **MathTex**: MathTex(r"e^{i\pi} + 1 = 0")
- **Code**: Code(code="print('hello')", language="python", font="Monospace")
- **BulletedList**: BulletedList("Item 1", "Item 2")

### Graphing & Coordinate Systems
- **Axes**: Axes(x_range=[-5, 5, 1], y_range=[-3, 3, 1], x_length=10, y_length=6)
- **NumberPlane**: NumberPlane(x_range, y_range)
- **NumberLine**: NumberLine(x_range, length=10)
- **Functions**: axes.plot(lambda x: x**2, color=BLUE)
- **Parametric**: axes.plot_parametric_curve(lambda t: np.array([t, t**2, 0]), t_range=[0, 1])
- **Implicit**: ImplicitFunction(lambda x, y: x**2 + y**2 - 1)

### Matrices & Tables
- **Matrix**: Matrix([[1, 0], [0, 1]])
- **IntegerMatrix**: IntegerMatrix([[1, 2], [3, 4]])
- **DecimalMatrix**: DecimalMatrix([[1.5, 2.0], [3.1, 4.2]])
- **Table**: Table([["Row1", "Val1"], ["Row2", "Val2"]])
- **MathTable**: MathTable([[r"x", r"x^2"], [r"y", r"y^2"]])

### 3D Mobjects
- **Shapes**: Sphere, Cube, Prism, Cone, Cylinder, Torus
- **Surface**: Surface(lambda u, v: np.array([...]), u_range, v_range)
- **Axes**: ThreeDAxes(x_range, y_range, z_range)

## 2. Animations

### Creation (Enter)
- **Draw**: Create(mob), DrawBorderThenFill(mob)
- **Text**: Write(mob), AddTextLetterByLetter(mob)
- **Fade**: FadeIn(mob, shift=UP), GrowFromCenter(mob), GrowArrow(arrow), SpinInFromNothing(mob)
- **Special**: SpiralIn(mob)

### Fading (Exit)
- **Fade**: FadeOut(mob, shift=DOWN), ShrinkToCenter(mob)
- **Uncreate**: Uncreate(mob), Unwrite(mob)

### Transformation
- **General**: Transform(m1, m2), ReplacementTransform(m1, m2)
- **Matching**: TransformMatchingTex(m1, m2), TransformMatchingShapes(m1, m2)
- **Restore**: Restore(mob) (use with mob.save_state())

### Movement & Indication
- **Move**: MoveToTarget(mob) (requires mob.generate_target())
- **Path**: MoveAlongPath(mob, path_mobject)
- **Indicate**: Indicate(mob, color=RED), Flash(point), FocusOn(point)
- **Highlight**: Circumscribe(mob), Wiggle(mob), ApplyWave(mob)

### Composition
- **Group**: AnimationGroup(anim1, anim2, lag_ratio=0.1)
- **Sequence**: Succession(anim1, anim2)
- **Lagged**: LaggedStart(anim1, anim2, lag_ratio=0.5)

## 3. Scenes & Cameras

### Scenes
- **Scene**: Base class. Use self.play(), self.wait().
- **ThreeDScene**: For 3D. Use self.move_camera(phi, theta, zoom).
  - self.begin_ambient_camera_rotation(rate=0.1)
  - self.set_camera_orientation(phi=75*DEGREES, theta=30*DEGREES)
- **MovingCameraScene**: For 2D camera movement.
  - self.camera.frame.animate.move_to(point).set(width=10)

## 4. Layout & Positioning (CRITICAL)

- **Safe Area (IMPORTANT):** Keep all content within 90% of the screen width/height to avoid cutoff.
  - Use buff=1.0 when placing objects near edges.
  - mob.to_edge(UP, buff=1.0)
- **Relative**: mob.next_to(other, direction, buff=0.5)
- **Alignment**: mob.align_to(other, direction)
- **Absolute**: mob.move_to(point), mob.shift(vector)
- **Grouping**: VGroup(m1, m2, m3).arrange(direction, buff=0.5)
- **Screen**: mob.to_edge(direction), mob.to_corner(direction)

## 5. Colors & Constants

- **Colors**: BLUE, RED, GREEN, YELLOW, WHITE, BLACK, GREY, PURPLE, ORANGE, TEAL, GOLD, MAROON, PINK
- **Modifiers**: BLUE_A (light), BLUE_E (dark)
- **Directions**: UP, DOWN, LEFT, RIGHT, UL, UR, DL, DR, IN, OUT, ORIGIN
- **Math**: PI, TAU, DEGREES

## 6. Best Practices & Common Pitfalls

- **VGroup**: Always group related objects (e.g., text and box) using VGroup before animating them together.
- **.animate**: Use mob.animate.method() for simple property changes (e.g., mob.animate.shift(UP).set_color(RED)).
- **Overlaps**: Check bounding boxes. Use next_to() with adequate buffering.
- **Z-Index**: Use mob.set_z_index(n) to control layering.
- **Run Time**: Adjust animation speed with run_time (e.g., Create(mob, run_time=2)).
- **Rate Functions**: Use rate_func=linear, smooth, there_and_back for different feels.
- **Indexing**: Avoid accessing VGroup elements by index (e.g., 'mob[2]') without verifying length. Use '*' unpacking with care in 'TransformMatchingTex'.
- **AnimationGroup**: 'AnimationGroup' does NOT have an '.add()' method. Collect animations in a list first, then unpack: 'AnimationGroup(*anims)'.
`
