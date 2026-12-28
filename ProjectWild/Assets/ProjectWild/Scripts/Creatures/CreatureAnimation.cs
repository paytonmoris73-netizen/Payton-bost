using UnityEngine;

namespace ProjectWild.Creatures
{
    /// <summary>
    /// Procedural animation: breathing, blinking, crest sway and expressions.
    /// Drivers (idle display, remote player) only set Speed, expression and hand targets.
    /// </summary>
    public class CreatureAnimation : MonoBehaviour
    {
        public Expression expression = Expression.Neutral;
        public float Speed { get; set; }

        CreatureAppearance look;
        Vector3 headRest, eyeScale, mouthScale;
        Quaternion[] crestRest;
        float phase, nextBlink, blink;

        public void Bind(CreatureAppearance appearance)
        {
            look = appearance;
            if (look == null || look.Head == null) { enabled = false; return; }
            headRest = look.Head.localPosition;
            eyeScale = look.LeftEye.localScale;
            mouthScale = look.Mouth.localScale;
            crestRest = new Quaternion[look.Crest.Length];
            for (int i = 0; i < crestRest.Length; i++) crestRest[i] = look.Crest[i].localRotation;
            phase = Random.value * 10f;
            enabled = true;
        }

        // After other scripts have placed the hands.
        void LateUpdate()
        {
            if (look != null) look.StretchArms();
        }

        void Update()
        {
            if (look == null || look.Head == null) return;
            float t = Time.time + phase;
            look.Head.localPosition = headRest + Vector3.up * (Mathf.Sin(t * (2f + Speed)) * 0.008f);

            float sway = Mathf.Sin(t * (3f + Speed * 2f)) * (3f + Speed * 4f);
            for (int i = 0; i < crestRest.Length; i++)
                look.Crest[i].localRotation = crestRest[i] * Quaternion.Euler(sway * (i % 2 == 0 ? 1f : -1f), 0f, 0f);

            if (Time.time > nextBlink) { blink = 0.12f; nextBlink = Time.time + Random.Range(2f, 5f); }
            blink -= Time.deltaTime;

            float eyeOpen = 1f;
            Vector3 mouth = mouthScale;
            switch (expression)
            {
                case Expression.Happy: eyeOpen = 0.75f; mouth = Vector3.Scale(mouthScale, new Vector3(1.4f, 1.8f, 1f)); break;
                case Expression.Surprised: eyeOpen = 1.25f; mouth = Vector3.Scale(mouthScale, new Vector3(0.7f, 3.5f, 1f)); break;
                case Expression.Focused: eyeOpen = 0.55f; mouth = Vector3.Scale(mouthScale, new Vector3(0.8f, 0.7f, 1f)); break;
            }
            if (blink > 0f) eyeOpen = 0.1f;
            var eye = new Vector3(eyeScale.x, eyeScale.y * eyeOpen, eyeScale.z);
            look.LeftEye.localScale = eye;
            look.RightEye.localScale = eye;
            look.Mouth.localScale = mouth;
        }
    }
}
