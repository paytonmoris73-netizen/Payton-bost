using System;
using System.Collections.Generic;
using ProjectWild.Core;
using UnityEngine;

/// <summary>Analytic world of axis aligned boxes, swept with sphere tracing.</summary>
class BoxWorld : ICollisionWorld
{
    public struct Box { public Vector3 min, max; public SurfaceInfo surface; }
    public readonly List<Box> boxes = new List<Box>();
    public readonly List<SwingInfo> swings = new List<SwingInfo>();

    public BoxWorld Add(Vector3 min, Vector3 max, SurfaceKind kind = SurfaceKind.Normal, bool climbable = false)
    {
        var s = SurfaceInfo.Default; s.kind = kind; s.climbable = climbable;
        boxes.Add(new Box { min = min, max = max, surface = s });
        return this;
    }

    static Vector3 Closest(Box b, Vector3 p) => new Vector3(
        Math.Clamp(p.x, b.min.x, b.max.x), Math.Clamp(p.y, b.min.y, b.max.y), Math.Clamp(p.z, b.min.z, b.max.z));

    // Capsules in this game are vertical or degenerate, so sample along the segment.
    static float Distance(Box box, Vector3 a, Vector3 b, out Vector3 point, out Vector3 normal)
    {
        float best = float.MaxValue; point = Vector3.zero; normal = Vector3.up;
        int samples = a == b ? 0 : 12;
        for (int i = 0; i <= samples; i++)
        {
            Vector3 p = samples == 0 ? a : a + (b - a) * (i / (float)samples);
            Vector3 c = Closest(box, p);
            float d = (p - c).magnitude;
            if (d < best) { best = d; point = c; normal = (p - c).normalized; }
        }
        return best;
    }

    public bool Cast(Vector3 a, Vector3 b, float radius, Vector3 dir, float distance, out CastHit hit)
    {
        hit = default;
        float best = float.MaxValue;
        foreach (var box in boxes)
        {
            float t = 0f;
            for (int i = 0; i < 64; i++)
            {
                float d = Distance(box, a + dir * t, b + dir * t, out var point, out var normal) - radius;
                if (d < 0.0005f)
                {
                    // Like Unity, ignore surfaces we are moving away from.
                    if (Vector3.Dot(dir, normal) < -0.001f && t < best && t <= distance)
                    {
                        best = t;
                        hit = new CastHit { distance = t, point = point, normal = normal, surface = box.surface };
                    }
                    break;
                }
                t += d;
                if (t > distance) break;
            }
        }
        return best < float.MaxValue;
    }

    public bool Depenetrate(Vector3 a, Vector3 b, float radius, out Vector3 push)
    {
        push = Vector3.zero;
        // Multiple passes so pushing out of one box doesn't leave us inside another.
        for (int pass = 0; pass < 3; pass++)
        {
            Vector3 passPush = Vector3.zero;
            foreach (var box in boxes)
            {
                float d = Distance(box, a + push + passPush, b + push + passPush, out _, out var normal);
                if (d > 1e-5f && d < radius) passPush += normal * (radius - d + 0.0005f);
            }
            if (passPush == Vector3.zero) break;
            push += passPush;
        }
        return push != Vector3.zero;
    }

    public bool FindGrip(Vector3 point, float reach, out CastHit hit)
    {
        hit = default;
        foreach (var box in boxes)
        {
            if (!box.surface.climbable) continue;
            Vector3 c = Closest(box, point);
            if ((point - c).magnitude > reach) continue;
            hit = new CastHit { point = c, normal = (point - c).normalized, surface = box.surface };
            return true;
        }
        return false;
    }

    public bool FindSwing(Vector3 point, float reach, out SwingInfo swing)
    {
        foreach (var s in swings)
        {
            Vector3 bottom = s.pivot + Vector3.down * s.length;
            float t = Math.Clamp(Vector3.Dot(point - s.pivot, bottom - s.pivot) / (s.length * s.length), 0f, 1f);
            if ((point - (s.pivot + (bottom - s.pivot) * t)).magnitude <= reach + 0.05f) { swing = s; return true; }
        }
        swing = default;
        return false;
    }
}
