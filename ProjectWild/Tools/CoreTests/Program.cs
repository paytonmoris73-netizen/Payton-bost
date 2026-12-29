using System;
using System.IO;
using ProjectWild.Core;
using UnityEngine;

static class Program
{
    static int failed, passed;
    const float Dt = 1f / 72f;

    static void Check(string name, bool ok, object detail = null)
    {
        if (ok) passed++; else failed++;
        Console.WriteLine($"{(ok ? "PASS" : "FAIL")}  {name}{(detail == null ? "" : "  [" + detail + "]")}");
    }

    static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
    static HandInput Hand(Vector3 offset, bool grip = false) => new HandInput { tracked = true, offset = offset, grip = grip };
    static readonly HandInput None = default;
    static BoxWorld Floor(SurfaceKind kind = SurfaceKind.Normal) => new BoxWorld().Add(V(-50, -1, -50), V(50, 0, 50), kind);

    static LocomotionSimulator Settled(BoxWorld w, LocomotionSettings s = null, float height = 1f)
    {
        var sim = new LocomotionSimulator(s ?? new LocomotionSettings(), w, V(0, height, 0));
        for (int i = 0; i < 144; i++) sim.Step(Dt, Vector3.zero, None, None);
        return sim;
    }

    /// <summary>Puts one hand on the floor ahead and pulls it backwards, then lets go.</summary>
    static (float planted, float total) Stroke(float dt, LocomotionSettings s = null, SurfaceKind kind = SurfaceKind.Normal)
    {
        var sim = Settled(Floor(kind), s);
        float z0 = sim.Head.z;
        sim.Step(dt, Vector3.zero, Hand(V(0, -0.3f, 0.5f)), None);
        for (float t = 0; t < 0.1f; t += dt)
            sim.Step(dt, Vector3.zero, Hand(V(0, -0.3f - 0.7f * Math.Min(1, (t + dt) / 0.1f), 0.5f)), None);
        const float stroke = 0.2f;
        int n = (int)Math.Round(stroke / dt);
        for (int i = 1; i <= n; i++)
            sim.Step(dt, Vector3.zero, Hand(V(0, -1f, 0.5f - 0.5f * i / n)), None);
        float planted = sim.Head.z - z0;
        for (float t = 0; t < 1.5f; t += dt) sim.Step(dt, Vector3.zero, Hand(V(0.3f, -0.1f, 0.1f)), None);
        return (planted, sim.Head.z - z0);
    }

    static int Main()
    {
        var s = new LocomotionSettings();
        var rest = Settled(Floor());
        float restY = s.bodyDrop + s.bodyRadius;
        Check("falls and rests on ground", rest.Grounded && Math.Abs(rest.Head.y - restY) < 0.03f, rest.Head);

        var (planted, total) = Stroke(Dt);
        Check("pulling a planted hand back moves the body forward", planted > 0.35f, planted);
        Check("momentum carries after release", total > planted + 0.2f, total);
        var fast = Stroke(1f / 120f).total;
        var slow = Stroke(1f / 45f).total;
        Check("similar distance at 45 and 120 Hz", Math.Abs(fast - slow) < 0.2f * fast, $"{slow:F2} vs {fast:F2}");
        var off = Stroke(Dt, new LocomotionSettings { armLocomotion = false }).total;
        Check("arm locomotion can be disabled", Math.Abs(off) < 0.05f, off);
        var icy = Stroke(Dt, null, SurfaceKind.NoGrip).total;
        Check("no-grip floor gives no traction", Math.Abs(icy) < 0.05f, icy);
        var gentle = Stroke(Dt, new LocomotionSettings { sensitivity = 0.5f }).planted;
        Check("lower sensitivity pushes less", gentle < planted * 0.75f, gentle);

        // Climbing
        var wall = Floor().Add(V(-5, 0, 0.6f), V(5, 20, 1.6f), SurfaceKind.Normal, true);
        var climb = Settled(wall);
        float y0 = climb.Head.y;
        float reach = 0.6f - climb.Head.z - s.handRadius;
        climb.Step(Dt, Vector3.zero, Hand(V(0, 0.4f, reach), true), None);
        Check("grip attaches to a climbable surface", climb.Left.mode == HandMode.Gripping, climb.Left.mode);
        for (int i = 1; i <= 36; i++) climb.Step(Dt, Vector3.zero, Hand(V(0, 0.4f - 0.8f * i / 36, reach), true), None);
        Check("pulling down climbs up", climb.Head.y - y0 > 0.7f, climb.Head.y - y0);
        float held = climb.Head.y;
        for (int i = 0; i < 72; i++) climb.Step(Dt, Vector3.zero, Hand(V(0, -0.4f, reach), true), None);
        Check("hanging does not sink", Math.Abs(climb.Head.y - held) < 0.01f, climb.Head.y - held);
        for (int i = 0; i < 36; i++) climb.Step(Dt, Vector3.zero, Hand(V(0, -0.4f, 0.1f)), None);
        Check("release falls", climb.Head.y < held - 0.5f, climb.Head.y);
        var smooth = Settled(Floor().Add(V(-5, 0, 0.6f), V(5, 20, 1.6f)));
        smooth.Step(Dt, Vector3.zero, Hand(V(0, 0.2f, 0.45f), true), None);
        Check("non climbable surface cannot be gripped", smooth.Left.mode != HandMode.Gripping, smooth.Left.mode);

        // Collision
        var bump = Settled(Floor().Add(V(-5, 0, 1), V(5, 5, 2)));
        bump.Launch(V(0, 2, 12));
        float maxZ = 0;
        for (int i = 0; i < 144; i++) { bump.Step(Dt, Vector3.zero, None, None); maxZ = Math.Max(maxZ, bump.Head.z); }
        Check("fast body does not pass through walls", maxZ <= 1 - s.bodyRadius + 0.02f, maxZ);
        var reachThrough = Settled(Floor().Add(V(-5, 0, 0.6f), V(5, 5, 0.8f)));
        for (int i = 0; i < 5; i++) reachThrough.Step(Dt, Vector3.zero, Hand(V(0, 0, 1.0f)), None);
        Check("hand stays on the near side of a wall", reachThrough.Left.position.z < 0.6f, reachThrough.Left.position);
        var room = Settled(Floor().Add(V(-5, 0, 0.5f), V(5, 5, 1.5f)));
        for (int i = 0; i < 72; i++) room.Step(Dt, V(0, 0, 0.02f), None, None);
        Check("walking in the room cannot enter walls", room.Head.z <= 0.5f - s.bodyRadius + 0.02f, room.Head.z);

        // Wall bounce: airborne, moving into a wall, hand strikes it.
        float Bounce(LocomotionSettings set, float speed)
        {
            var sim = new LocomotionSimulator(set, new BoxWorld().Add(V(-9, -9, 1), V(9, 19, 2)), V(0, 5, 0));
            sim.Launch(V(0, 0, speed));
            float min = 0;
            for (int i = 0; i < 60; i++)
            {
                sim.Step(Dt, Vector3.zero, Hand(sim.Head.z < 0.75f && i < 14 ? V(0, 0, 0.45f) : V(0, -0.3f, 0.05f)), None);
                min = Math.Min(min, sim.Velocity.z);
            }
            return -min;
        }
        float b = Bounce(new LocomotionSettings(), 6f);
        Check("wall strike redirects away from the wall", b > 1.5f, b);
        float huge = Bounce(new LocomotionSettings(), 14f);
        Check("bounce speed is capped", huge > 1.5f && huge <= s.maxBounceSpeed + 0.01f, huge);
        float noBounce = Bounce(new LocomotionSettings { wallBounce = false }, 6f);
        Check("wall bounce can be disabled", noBounce < b * 0.5f, noBounce);

        // Swinging
        var vines = Floor();
        vines.swings.Add(new SwingInfo { pivot = V(0, 8, 0), length = 4 });
        var sw = new LocomotionSimulator(new LocomotionSettings(), vines, V(0, 4.2f, -0.2f));
        sw.Launch(V(0, 0, 4));
        sw.Step(Dt, Vector3.zero, Hand(V(0, 0, 0.2f), true), None);
        Check("grabbing a vine starts a swing", sw.Left.mode == HandMode.Swinging, sw.Left.mode);
        float far = 0, rope = (sw.Left.position - V(0, 8, 0)).magnitude, drift = 0;
        for (int i = 0; i < 144; i++)
        {
            sw.Step(Dt, Vector3.zero, Hand(V(0, 0, 0.2f), true), None);
            far = Math.Max(far, sw.Head.z);
            drift = Math.Max(drift, Math.Abs((sw.Left.position - V(0, 8, 0)).magnitude - rope));
        }
        Check("swing carries forward", far > 1f, far);
        Check("rope length is constant", drift < 0.01f, drift);
        var sw2 = new LocomotionSimulator(new LocomotionSettings(), vines, V(0, 4.2f, -0.2f));
        sw2.Launch(V(0, 0, 4));
        for (int i = 0; i < 20; i++) sw2.Step(Dt, Vector3.zero, Hand(V(0, 0, 0.2f), true), None);
        sw2.Step(Dt, Vector3.zero, Hand(V(0, 0, 0.2f)), None);
        Check("releasing a swing keeps momentum", sw2.Velocity.z > 2f && sw2.Left.mode == HandMode.Free, sw2.Velocity);

        // Jumping
        var j = Settled(Floor(), new LocomotionSettings { buttonJump = true });
        Check("button jump from ground", j.ButtonJump());
        for (int i = 0; i < 18; i++) j.Step(Dt, Vector3.zero, None, None);
        Check("button jump gains height", j.Head.y > restY + 0.4f, j.Head.y);
        Check("no double jump", !j.ButtonJump());
        var p = Settled(Floor());
        for (int i = 0; i < 8; i++) p.Step(Dt, V(0, 0.025f, 0), None, None);
        for (int i = 0; i < 18; i++) p.Step(Dt, Vector3.zero, None, None);
        Check("quick physical rise jumps", p.Head.y > restY + 0.35f, p.Head.y);
        var push = Settled(Floor());
        for (int i = 0; i < 3; i++) push.Step(Dt, Vector3.zero, Hand(V(-0.2f, -0.85f, 0)), Hand(V(0.2f, -0.85f, 0)));
        for (int i = 1; i <= 8; i++)
            push.Step(Dt, Vector3.zero, Hand(V(-0.2f, -0.85f - 0.03f * i, 0)), Hand(V(0.2f, -0.85f - 0.03f * i, 0)));
        float top = 0;
        for (int i = 0; i < 72; i++) { push.Step(Dt, Vector3.zero, None, None); top = Math.Max(top, push.Head.y); }
        Check("pushing both hands down jumps", top > restY + 0.45f, top);

        // Momentum and skill
        var tap = Settled(Floor());
        tap.Launch(V(0, 2, 5));
        for (int i = 0; i < 18; i++) tap.Step(Dt, Vector3.zero, None, None);
        for (int i = 0; i < 60 && tap.Head.y > 1.0f; i++) tap.Step(Dt, Vector3.zero, None, None);
        float speedBefore = tap.Velocity.z;
        for (int i = 0; i < 2; i++) tap.Step(Dt, Vector3.zero, Hand(V(0, -1.0f, 0.2f)), None);
        tap.Step(Dt, Vector3.zero, Hand(V(0, -0.5f, 0.2f)), None);
        Check("a brief touch keeps most momentum", speedBefore > 3f && tap.Velocity.z > speedBefore * 0.6f, $"{speedBefore:F2} -> {tap.Velocity.z:F2}");

        // Alternate hands, each sweeping back through the floor.
        var run = Settled(Floor());
        HandInput lift = Hand(V(0.3f, -0.2f, 0.2f));
        float firstSpeed = 0, lastSpeed = 0;
        for (int stroke = 0; stroke < 6; stroke++)
        {
            float peak = 0;
            for (int i = 0; i < 18; i++)
            {
                float u = i / 17f;
                var h = Hand(V(stroke % 2 == 0 ? -0.2f : 0.2f, i < 3 ? -0.5f - 0.17f * i : -0.9f, 0.45f - 0.8f * u));
                run.Step(Dt, Vector3.zero, stroke % 2 == 0 ? h : lift, stroke % 2 == 0 ? lift : h);
                peak = Math.Max(peak, run.Velocity.z);
            }
            if (stroke == 0) firstSpeed = peak;
            lastSpeed = peak;
        }
        Check("alternating hand strokes sustain a run", run.Head.z > 2f && lastSpeed >= firstSpeed * 0.9f, $"z {run.Head.z:F2}, {firstSpeed:F2} -> {lastSpeed:F2}");

        var hop = Settled(Floor());
        int hops = 0;
        for (int n = 0; n < 3; n++)
        {
            for (int i = 0; i < 144 && !hop.Grounded; i++) hop.Step(Dt, Vector3.zero, None, None);
            for (int i = 0; i < 3; i++) hop.Step(Dt, Vector3.zero, Hand(V(-0.2f, -0.85f, 0)), Hand(V(0.2f, -0.85f, 0)));
            for (int i = 1; i <= 8; i++)
                hop.Step(Dt, Vector3.zero, Hand(V(-0.2f, -0.85f - 0.03f * i, 0)), Hand(V(0.2f, -0.85f - 0.03f * i, 0)));
            float peak = 0;
            for (int i = 0; i < 36; i++) { hop.Step(Dt, Vector3.zero, None, None); peak = Math.Max(peak, hop.Head.y); }
            if (peak > restY + 0.35f) hops++;
        }
        Check("consecutive jumps work", hops == 3, hops);

        // Tracking errors
        var glitch = Settled(Floor());
        for (int i = 0; i < 5; i++) glitch.Step(Dt, Vector3.zero, Hand(V(0, -0.85f, 0.3f)), None);
        Vector3 stood = glitch.Head;
        glitch.Step(Dt, Vector3.zero, Hand(V(0, -0.85f, -0.25f)), None);
        for (int i = 0; i < 20; i++) glitch.Step(Dt, Vector3.zero, Hand(V(0, -0.85f, -0.25f)), None);
        Check("a tracking jump does not move the body", (glitch.Head - stood).magnitude < 0.1f, (glitch.Head - stood).magnitude);
        glitch.Step(Dt, Vector3.zero, new HandInput { tracked = false }, None);
        glitch.Step(Dt, Vector3.zero, Hand(V(0.4f, 0, 0.4f)), None);
        Check("regaining tracking does not spike velocity", glitch.Velocity.magnitude < 1f, glitch.Velocity);

        // Sliding
        var ice = Settled(Floor(SurfaceKind.Slide));
        var rough = Settled(Floor());
        float Glide(LocomotionSimulator sim)
        {
            sim.Launch(V(0, 0, 5));
            for (int i = 0; i < 72; i++) sim.Step(Dt, Vector3.zero, None, None);
            return sim.Head.z;
        }
        float gi = Glide(ice), gr = Glide(rough);
        Check("slide surfaces keep momentum", gi > 3.5f && gr < 1.5f, $"slide {gi:F2}, normal {gr:F2}");

        // Launch pads and limits
        var l = Settled(Floor());
        l.Launch(V(0, 100, 0));
        Check("launch speed is clamped", l.Velocity.magnitude <= s.terminalSpeed + 0.01f, l.Velocity);
        var noPad = Settled(Floor(), new LocomotionSettings { launchPads = false });
        noPad.Launch(V(0, 8, 0));
        Check("launch pads can be disabled", noPad.Velocity.y < 1f);
        l.Teleport(V(3, 2, 3));
        Check("teleport resets momentum", l.Velocity == Vector3.zero && l.Head == V(3, 2, 3));
        var stall = Settled(Floor());
        stall.Launch(V(3, 3, 3));
        stall.Step(2f, Vector3.zero, None, None);
        Check("a long frame hitch stays bounded", (stall.Head - V(0, restY, 0)).magnitude < 1.5f, stall.Head);

        foreach (var (target, arc) in new[] { (V(0, 0.775f, 8), 2f), (V(5, 4.775f, 3), 1.5f), (V(-10, 3f, 0), 3f) })
        {
            var pad = Settled(Floor());
            Vector3 from = pad.Head;
            pad.Launch(Ballistics.Solve(from, target, arc, s.gravity, s.airDrag));
            float closest = float.MaxValue;
            for (int i = 0; i < 300; i++) { pad.Step(Dt, Vector3.zero, None, None); closest = Math.Min(closest, (pad.Head - target).magnitude); }
            Check("launch arc reaches " + target, closest < 0.6f, closest);
        }

        // Match rules
        var m = new MatchRules { countdownSeconds = 1, roundSeconds = 10 };
        m.AddPlayer(1);
        Check("match needs two players", !m.Start(MatchMode.Tag, 1));
        m.AddPlayer(2); m.AddPlayer(3);
        m.Start(MatchMode.Tag, 1);
        Check("no tags during countdown", !m.TryTag(1, 2));
        m.Tick(1.1f);
        Check("tag passes the role", m.TryTag(1, 2) && m.RoleOf(2) == PlayerRole.Tagger && m.RoleOf(1) == PlayerRole.Runner);
        Check("no instant tag back", !m.TryTag(2, 1));
        m.Tick(2.1f);
        Check("tag back after immunity", m.TryTag(2, 1));
        m.Tick(20f);
        Check("round times out", m.Phase == MatchPhase.Finished);
        m.Start(MatchMode.Infection, 1); m.Tick(1.1f);
        m.TryTag(1, 2);
        Check("infection spreads", m.RoleOf(1) == PlayerRole.Tagger && m.RoleOf(2) == PlayerRole.Tagger);
        m.TryTag(2, 3);
        Check("infection ends when all are caught", m.Phase == MatchPhase.Finished);
        m.Start(MatchMode.Tag, 1); m.Tick(1.1f); m.RemovePlayer(1);
        Check("leaving tagger is replaced", m.RoleOf(2) == PlayerRole.Tagger || m.RoleOf(3) == PlayerRole.Tagger);

        // Snapshot
        float h2 = MathF.Sqrt(0.5f);
        var snap = new PlayerSnapshot
        {
            playerId = 7, time = 2.5f, head = V(1, 2, 3), leftHand = V(0.6f, 1.4f, 3.3f), rightHand = V(1.4f, 1.5f, 2.9f),
            headRotation = new Quaternion(0, 0, 0, 1), leftRotation = new Quaternion(0.5f, -0.5f, 0.5f, -0.5f),
            rightRotation = new Quaternion(0, h2, 0, h2), creature = 3, role = PlayerRole.Tagger
        };
        var ms = new MemoryStream();
        snap.Write(new BinaryWriter(ms));
        ms.Position = 0;
        var back = PlayerSnapshot.Read(new BinaryReader(ms));
        float Angle(Quaternion a, Quaternion c) =>
            2f * MathF.Acos(MathF.Min(1f, MathF.Abs(a.x * c.x + a.y * c.y + a.z * c.z + a.w * c.w))) * 180f / MathF.PI;
        Check("snapshot round trips", ms.Length == PlayerSnapshot.Size && back.playerId == 7 && back.head == snap.head
              && back.creature == 3 && back.role == PlayerRole.Tagger, ms.Length + " bytes");
        Check("compressed hands stay within 2 mm", (back.leftHand - snap.leftHand).magnitude < 0.002f
              && (back.rightHand - snap.rightHand).magnitude < 0.002f);
        Check("compressed rotations stay within 0.5 degrees", Angle(back.leftRotation, snap.leftRotation) < 0.5f
              && Angle(back.rightRotation, snap.rightRotation) < 0.5f, Angle(back.leftRotation, snap.leftRotation));

        // Voice meter
        var vm = new VoiceMeter();
        Check("voice starts silent", vm.Loudness == 0f && vm.Tier == VoiceTier.Quiet);
        for (int i = 0; i < 200; i++) vm.Push(0.005f, Dt);   // below the floor
        Check("quiet breath stays quiet", vm.Loudness < 0.02f && vm.Tier == VoiceTier.Quiet, vm.Loudness);
        for (int i = 0; i < 400; i++) vm.Push(1f, Dt);        // a sustained shout
        Check("a shout reaches extra loud", vm.Loudness > 0.95f && vm.Tier == VoiceTier.ExtraLoud, vm.Loudness);
        float shoutPeak = vm.Loudness;
        for (int i = 0; i < 400; i++) vm.Push(0f, Dt);        // then silence
        Check("the face relaxes after a shout", vm.Loudness < 0.05f && vm.Loudness < shoutPeak, vm.Loudness);
        var vm2 = new VoiceMeter();
        vm2.Push(1f, Dt);
        float afterOne = vm2.Loudness;
        vm2.Reset();
        Check("voice rises over time, not in one frame", afterOne < 0.5f && vm2.Loudness == 0f, afterOne);
        var vm3 = new VoiceMeter();
        for (int i = 0; i < 60; i++) vm3.Push(0.14f, Dt);     // a normal speaking level
        Check("normal speech reads as normal", vm3.Tier == VoiceTier.Normal || vm3.Tier == VoiceTier.Loud, vm3.Loudness);
        bool bounded = true;
        var vm4 = new VoiceMeter();
        var rnd = new Random(1);
        for (int i = 0; i < 2000; i++) { vm4.Push((float)rnd.NextDouble() * 2f, Dt); if (vm4.Loudness < 0f || vm4.Loudness > 1f) bounded = false; }
        Check("loudness is always within 0 and 1", bounded, vm4.Loudness);

        // Allocation free stepping
        var allocWorld = Settled(Floor());
        long before = GC.GetAllocatedBytesForCurrentThread();
        for (int i = 0; i < 500; i++) allocWorld.Step(Dt, Vector3.zero, Hand(V(0, -0.9f, 0.2f)), Hand(V(0.2f, -0.2f, 0.2f)));
        long bytes = GC.GetAllocatedBytesForCurrentThread() - before;
        Check("movement step allocates no memory", bytes == 0, bytes);

        // --- Multiplayer: snapshot voice sync ---
        var qid = new Quaternion(0f, 0f, 0f, 1f);
        var snapV = new PlayerSnapshot {
            playerId = 7, time = 1.5f,
            head = new Vector3(1f, 1.6f, -2f), headRotation = qid,
            leftHand = new Vector3(0.7f, 1.2f, -1.9f), leftRotation = qid,
            rightHand = new Vector3(1.3f, 1.2f, -1.9f), rightRotation = qid,
            creature = 3, role = PlayerRole.Tagger, voice = 200,
        };
        var msV = new System.IO.MemoryStream();
        using (var w = new System.IO.BinaryWriter(msV, System.Text.Encoding.UTF8, true)) snapV.Write(w);
        Check("a snapshot is exactly Size bytes on the wire", msV.Length == PlayerSnapshot.Size, msV.Length);
        msV.Position = 0;
        PlayerSnapshot backV;
        using (var r = new System.IO.BinaryReader(msV)) backV = PlayerSnapshot.Read(r);
        Check("voice survives the round trip", backV.voice == 200 && backV.role == PlayerRole.Tagger && backV.creature == 3, backV.voice);

        // --- Multiplayer: a tagger's hand reaching a runner ---
        var taggerSnap = new PlayerSnapshot { playerId = 1, head = new Vector3(0, 1.6f, 0),
            leftHand = new Vector3(0, 1.6f, 0), rightHand = new Vector3(5, 1.6f, 0) };
        var closeRunner = new PlayerSnapshot { playerId = 2, head = new Vector3(0.2f, 1.6f, 0) };
        var farRunner = new PlayerSnapshot { playerId = 3, head = new Vector3(4, 1.6f, 0) };
        Check("a hand on the runner's head is in reach", TagDetection.InReach(taggerSnap, closeRunner, TagDetection.Reach));
        Check("a runner across the map is not", !TagDetection.InReach(taggerSnap, farRunner, TagDetection.Reach));

        // --- Multiplayer: tag transfers the role through the rules ---
        var match = new MatchRules { countdownSeconds = 0f };
        match.AddPlayer(1); match.AddPlayer(2);
        match.Start(MatchMode.Tag, 1);
        match.Tick(0.01f); // leave countdown -> player 1 is the tagger
        bool wasTagged = false;
        if (TagDetection.InReach(taggerSnap, closeRunner, TagDetection.Reach))
            wasTagged = match.TryTag(1, 2);
        Check("reaching a runner makes them the new tagger",
            wasTagged && match.RoleOf(2) == PlayerRole.Tagger && match.RoleOf(1) == PlayerRole.Runner);

        Console.WriteLine($"\n{passed} passed, {failed} failed");
        return failed == 0 ? 0 : 1;
    }
}
