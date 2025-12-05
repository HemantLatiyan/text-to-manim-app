package prompts

// ManimReference contains a condensed but comprehensive reference manual based on the official Manim v0.19.1 documentation.
const ManimReference = `
# Manim Reference Manual (v0.19.1)

## 1. Mobjects (Mathematical Objects)

### Geometry - Arc & Curves
- **Arc**: Arc(start_angle=0, angle=TAU/4, radius=1)
- **ArcBetweenPoints**: ArcBetweenPoints(start, end, angle=TAU/4)
- **Circle**: Circle(radius=1, color=BLUE)
- **Dot**: Dot(point=ORIGIN, radius=0.08)
- **Ellipse**: Ellipse(width=4, height=2)
- **Annulus**: Annulus(inner_radius=0.5, outer_radius=1)
- **Sector**: Sector(outer_radius=1, inner_radius=0, start_angle=0, angle=TAU/4)
- **AnnularSector**: AnnularSector(inner_radius=0.5, outer_radius=1, angle=TAU/4)

### Geometry - Lines & Arrows
- **Line**: Line(start, end)
- **DashedLine**: DashedLine(start, end, dash_length=0.2)
- **Arrow**: Arrow(start, end, buff=0.25)
- **DoubleArrow**: DoubleArrow(start, end)
- **Vector**: Vector(direction)
- **TangentLine**: TangentLine(vmob, alpha, length=1)

### Geometry - Polygons & Shapes
- **Polygon**: Polygon(*vertices)
- **RegularPolygon**: RegularPolygon(n=6)
- **Triangle**: Triangle()
- **Rectangle**: Rectangle(width=4, height=2)
- **Square**: Square(side_length=2)
- **RoundedRectangle**: RoundedRectangle(corner_radius=0.5, width=4, height=2)
- **Star**: Star(n=5, outer_radius=2, inner_radius=1)
- **Cutout**: Cutout(main_shape, *shapes_to_cut)
- **ConvexHull**: ConvexHull(*points)

### Geometry - Annotations
- **Brace**: Brace(mobject, direction=DOWN)
- **BraceBetweenPoints**: BraceBetweenPoints(point_1, point_2, direction=ORIGIN)
- **BraceLabel**: BraceLabel(obj, text, direction=DOWN)
- **Angle**: Angle(line1, line2)
- **RightAngle**: RightAngle(line1, line2, length=0.3)

### Text & Tex
- **Text**: Text("Hello World", font_size=48, color=WHITE, weight=BOLD)
  - **Weights**: THIN, ULTRALIGHT, LIGHT, NORMAL, MEDIUM, SEMIBOLD, BOLD, ULTRABOLD, HEAVY
- **Tex**: Tex(r"LaTeX code", color=BLUE)
- **MathTex**: MathTex(r"e^{i\pi} + 1 = 0")
- **Title**: Title("Title Text")
- **Paragraph**: Paragraph("Long text", line_length=30)
- **BulletedList**: BulletedList("Item 1", "Item 2", "Item 3")
- **Code**: Code(code="print('hello')", language="python", font="Monospace")
- **MarkupText**: MarkupText("<b>Bold</b> and <i>italic</i>")

### Graphing & Coordinate Systems
- **Axes**: Axes(x_range=[-5, 5, 1], y_range=[-3, 3, 1], x_length=10, y_length=6)
- **NumberPlane**: NumberPlane(x_range=[-7, 7], y_range=[-5, 5])
- **ComplexPlane**: ComplexPlane(x_range=[-3, 3], y_range=[-3, 3])
- **NumberLine**: NumberLine(x_range=[-5, 5, 1], length=10)
- **Plotting**: axes.plot(lambda x: x**2, color=BLUE)
- **Parametric**: axes.plot_parametric_curve(lambda t: np.array([np.cos(t), np.sin(t), 0]), t_range=[0, TAU])
- **ParametricFunction**: ParametricFunction(lambda t: np.array([np.cos(t), np.sin(t), 0]), t_range=[0, TAU])
- **ImplicitFunction**: ImplicitFunction(lambda x, y: x**2 + y**2 - 1)
- **FunctionGraph**: FunctionGraph(lambda x: x**2, x_range=[-2, 2])

### Matrices & Tables
- **Matrix**: Matrix([[1, 0], [0, 1]])
- **IntegerMatrix**: IntegerMatrix([[1, 2], [3, 4]])
- **DecimalMatrix**: DecimalMatrix([[1.5, 2.0]])
- **MobjectMatrix**: MobjectMatrix([[Circle(), Square()]])
- **Table**: Table([["Row1", "Val1"], ["Row2", "Val2"]])
- **MathTable**: MathTable([[r"x", r"x^2"], [r"y", r"y^2"]])

### Value Trackers
- **ValueTracker**: ValueTracker(0) - track numeric values for animations
- **ComplexValueTracker**: ComplexValueTracker(0+0j) - for complex numbers

### Vector Fields
- **ArrowVectorField**: ArrowVectorField(lambda p: np.array([p[1], -p[0], 0]))
- **StreamLines**: StreamLines(lambda p: np.array([p[1], -p[0], 0]))

### Graphs (Network)
- **Graph**: Graph(vertices, edges, layout="circular")
- **DiGraph**: DiGraph(vertices, edges) - directed graph

### 3D Mobjects
- **Sphere**: Sphere(radius=1, resolution=(24, 24))
- **Cube**: Cube(side_length=2)
- **Prism**: Prism(dimensions=[2, 1, 1])
- **Cone**: Cone(base_radius=1, height=2)
- **Cylinder**: Cylinder(radius=0.5, height=2)
- **Torus**: Torus(major_radius=1, minor_radius=0.25)
- **Dot3D**: Dot3D(point=ORIGIN)
- **Line3D**: Line3D(start, end)
- **Arrow3D**: Arrow3D(start, end)
- **Surface**: Surface(lambda u, v: np.array([u, v, func(u,v)]), u_range, v_range, resolution=(24, 24))
- **ThreeDAxes**: ThreeDAxes(x_range, y_range, z_range)

## 2. Animations

### Creation (Enter)
- **Create**: Create(mob) - draw stroke then fill
- **DrawBorderThenFill**: DrawBorderThenFill(mob)
- **Write**: Write(text_mob) - for text/tex
- **AddTextLetterByLetter**: AddTextLetterByLetter(text, time_per_char=0.1)
- **AddTextWordByWord**: AddTextWordByWord(text)
- **TypeWithCursor**: TypeWithCursor(text, cursor)
- **SpiralIn**: SpiralIn(mob)
- **ShowIncreasingSubsets**: ShowIncreasingSubsets(group)

### Fading
- **FadeIn**: FadeIn(mob, shift=UP, scale=0.5)
- **FadeOut**: FadeOut(mob, shift=DOWN)

### Growing
- **GrowFromCenter**: GrowFromCenter(mob)
- **GrowFromEdge**: GrowFromEdge(mob, edge=DOWN)
- **GrowFromPoint**: GrowFromPoint(mob, point)
- **GrowArrow**: GrowArrow(arrow)
- **SpinInFromNothing**: SpinInFromNothing(mob)

### Removal (Exit)
- **Uncreate**: Uncreate(mob) - reverse of Create
- **Unwrite**: Unwrite(text) - reverse of Write
- **ShrinkToCenter**: ShrinkToCenter(mob)

### Transformation
- **Transform**: Transform(mob1, mob2)
- **ReplacementTransform**: ReplacementTransform(mob1, mob2) - replaces mob1 with mob2
- **TransformFromCopy**: TransformFromCopy(mob1, mob2)
- **TransformMatchingTex**: TransformMatchingTex(tex1, tex2)
- **TransformMatchingShapes**: TransformMatchingShapes(mob1, mob2)
- **FadeTransform**: FadeTransform(mob1, mob2)
- **FadeToColor**: FadeToColor(mob, color)
- **MoveToTarget**: MoveToTarget(mob) - requires mob.generate_target() first
- **Restore**: Restore(mob) - requires mob.save_state() first

### Movement
- **MoveAlongPath**: MoveAlongPath(mob, path)
- **Rotate**: Rotate(mob, angle=PI, axis=OUT)
- **Rotating**: Rotating(mob, radians=TAU, run_time=2) - continuous rotation
- **Homotopy**: Homotopy(function, mob)
- **ChangeSpeed**: ChangeSpeed(animation, speedinfo)

### Indication
- **Indicate**: Indicate(mob, color=YELLOW)
- **Flash**: Flash(point, color=YELLOW)
- **FocusOn**: FocusOn(point)
- **Circumscribe**: Circumscribe(mob)
- **Wiggle**: Wiggle(mob)
- **ApplyWave**: ApplyWave(mob)
- **Blink**: Blink(mob) - for blinking effect
- **ShowPassingFlash**: ShowPassingFlash(mob)

### Composition
- **AnimationGroup**: AnimationGroup(*animations, lag_ratio=0)
- **Succession**: Succession(*animations)
- **LaggedStart**: LaggedStart(*animations, lag_ratio=0.5)
- **LaggedStartMap**: LaggedStartMap(animation_class, mobject_group)
- **Wait**: Wait(duration=1)

### Numbers
- **ChangeDecimalToValue**: ChangeDecimalToValue(decimal_mob, target_value)
- **ChangingDecimal**: ChangingDecimal(decimal_mob, func)

### Updaters
- **TracedPath**: TracedPath(mob.get_center, stroke_color=WHITE, dissipating_time=0.5)
- **AnimatedBoundary**: AnimatedBoundary(mob)

### Rate Functions (for rate_func parameter)
- **smooth** - default, smooth start and end
- **linear** - constant speed
- **rush_into** - accelerate (ease in)
- **rush_from** - decelerate (ease out) 
- **slow_into** - slow at end
- **double_smooth** - extra smooth
- **there_and_back** - go there and return
- **there_and_back_with_pause** - pause in middle
- **running_start** - slight backup first
- **wiggle** - oscillating
- **lingering** - slow finish
- **exponential_decay** - fast start, slow end
- **Custom**: rate_func=lambda t: t**3 (for custom easing)

## 3. Scenes & Cameras

### Scene Types
- **Scene**: Base class for 2D. Use self.play(), self.wait(), self.add(), self.remove()
- **ThreeDScene**: For 3D content. Adds camera controls.
- **MovingCameraScene**: 2D scene with camera movement.
- **ZoomedScene**: Scene with zoom capabilities.
- **VectorScene**: For vector/linear algebra visualizations.
- **LinearTransformationScene**: For matrix/transformation visualizations.

### ThreeDScene Camera Methods
- **self.set_camera_orientation(phi=75*DEGREES, theta=30*DEGREES, zoom=1)** - set initial view
- **self.move_camera(phi=60*DEGREES, theta=45*DEGREES, run_time=2)** - animate camera (call DIRECTLY, not in play())
- **self.begin_ambient_camera_rotation(rate=0.1)** - start auto-rotation
- **self.stop_ambient_camera_rotation()** - stop auto-rotation
- **self.add_fixed_in_frame_mobjects(mob)** - keep 2D text/labels fixed

### MovingCameraScene
- **self.camera.frame.animate.move_to(point).set(width=10)** - animate camera

## 4. Layout & Positioning

### Absolute Positioning
- **mob.move_to(point)** - move center to point
- **mob.shift(vector)** - shift by vector
- **mob.to_edge(direction, buff=0.5)** - move to screen edge
- **mob.to_corner(corner, buff=0.5)** - move to screen corner

### Relative Positioning
- **mob.next_to(other, direction, buff=0.5)** - position relative to another object
- **mob.align_to(other, direction)** - align edges

### Grouping & Arrangement
- **VGroup(*mobjects)** - group mobjects
- **group.arrange(DOWN, buff=0.5)** - arrange vertically
- **group.arrange(RIGHT, buff=0.5)** - arrange horizontally (there is NO HGroup class!)
- **group.arrange_in_grid(rows=2, cols=3)** - arrange in grid

### Safe Areas
- Keep content within 90% of screen (use buff=1.0 near edges)
- Use config.frame_width/frame_height for screen dimensions

## 5. Colors & Constants

### Colors
BLUE, RED, GREEN, YELLOW, WHITE, BLACK, GREY, PURPLE, ORANGE, TEAL, GOLD, MAROON, PINK, CYAN
**Modifiers**: BLUE_A (lightest) to BLUE_E (darkest)

### Directions
UP, DOWN, LEFT, RIGHT, UL (upper left), UR, DL, DR, ORIGIN, IN, OUT

### Math Constants
PI, TAU (2*PI), DEGREES (PI/180)

## 6. Common Methods

### Appearance
- mob.set_color(color)
- mob.set_fill(color, opacity)
- mob.set_stroke(color, width)
- mob.set_opacity(value)
- mob.scale(factor)
- mob.rotate(angle, axis=OUT)
- mob.flip(axis=RIGHT)

### Information
- mob.get_center()
- mob.get_width() / mob.get_height()
- mob.get_corner(direction)
- mob.get_edge_center(direction)

### State
- mob.save_state() - save current state
- mob.restore() - restore to saved state
- mob.generate_target() - create target for MoveToTarget
- mob.copy() - create copy

### Z-Index
- mob.set_z_index(value)
- mob.add_background_rectangle(color=BLACK, opacity=0.7)

## 7. ANTI-PATTERNS (NEVER DO THESE)

### Classes That Don't Exist
- ❌ Plane() → ✅ NumberPlane() or Surface()
- ❌ ParametricCurve() → ✅ ParametricFunction()
- ❌ ParametricSurface() → ✅ Surface()
- ❌ HGroup() → ✅ VGroup(*items).arrange(RIGHT)

### Deprecated/Removed Methods
- ❌ mob.set_gloss() → REMOVED in v0.19, just remove this call
- ❌ self.camera.get_left/right/top/bottom() → ✅ Use config.frame_width/height
- ❌ self.camera.set_field_of_view() → ✅ Use self.camera.set_focal_distance()
- ❌ mob.get_top_left() → ✅ Use mob.get_corner(UL)
- ❌ Brace.get_text(font_size=24) → ✅ Brace.get_text("label").scale(0.5)

### Common Mistakes
- ❌ self.play(self.move_camera(...)) → ✅ Call self.move_camera() directly
- ❌ self.play(self.add(mob)) → ✅ Call self.add() directly (returns None)
- ❌ AnimationGroup().add(anim) → ✅ AnimationGroup(*anims) (immutable)
- ❌ Empty VGroup() then animate → ✅ Add at least one element first
- ❌ Text in ThreeDScene without fixed_in_frame → ✅ self.add_fixed_in_frame_mobjects(text)

### Rate Functions That DON'T EXIST
- ❌ ease_in_cubic, ease_out_cubic, ease_in_out → ✅ Use rush_into, rush_from, smooth
- ❌ ease_in, ease_out → ✅ Use rush_into, rush_from
- For cubic easing use: rate_func=lambda t: t**3 (ease in) or rate_func=lambda t: 1-(1-t)**3 (ease out)

### PERFORMANCE KILLERS (Cause Long Renders)
- ❌ surface.add_updater(lambda m: m.become(Surface(...))) → Recreates mesh every frame!
  ✅ Pre-create states: flat = Surface(...); curved = Surface(...); self.play(Transform(flat, curved))
- ❌ TracedPath() with no limit → ✅ TracedPath(..., dissipating_time=0.5)
- ❌ 100+ Dot objects → ✅ Max 20-30 objects
- ❌ Complex math in updaters → ✅ Pre-calculate path, use MoveAlongPath()
- ❌ Many active updaters → ✅ Max 5-10, clear when done: mob.clear_updaters()
- ❌ High resolution surfaces → ✅ resolution=(15, 15) for social, (20, 20) max
`
