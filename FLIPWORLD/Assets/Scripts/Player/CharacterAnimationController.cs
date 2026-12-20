using UnityEngine;

namespace FlipWorld.Player
{
    public class CharacterAnimationController : MonoBehaviour
    {
        private Animator _animator;

        private static readonly int SpeedHash = Animator.StringToHash("Speed");
        private static readonly int GroundedHash = Animator.StringToHash("Grounded");
        private static readonly int FallingHash = Animator.StringToHash("Falling");
        private static readonly int JumpHash = Animator.StringToHash("Jump");
        private static readonly int DashHash = Animator.StringToHash("Dash");
        private static readonly int LandHash = Animator.StringToHash("Land");
        private static readonly int GravityFlipHash = Animator.StringToHash("GravityFlip");

        private bool _wasGrounded;

        private void Awake()
        {
            _animator = GetComponent<Animator>();
        }

        public void SetSpeed(float normalizedSpeed)
        {
            if (_animator) _animator.SetFloat(SpeedHash, normalizedSpeed, 0.1f, Time.deltaTime);
        }

        public void SetGrounded(bool grounded)
        {
            if (_animator) _animator.SetBool(GroundedHash, grounded);

            if (grounded && !_wasGrounded)
                TriggerLand();

            _wasGrounded = grounded;
        }

        public void SetFalling(bool falling)
        {
            if (_animator) _animator.SetBool(FallingHash, falling);
        }

        public void SetDashing(bool dashing)
        {
            if (_animator) _animator.SetBool(DashHash, dashing);
        }

        public void TriggerJump()
        {
            if (_animator) _animator.SetTrigger(JumpHash);
        }

        public void TriggerLand()
        {
            if (_animator) _animator.SetTrigger(LandHash);
        }

        public void TriggerGravityFlip()
        {
            if (_animator) _animator.SetTrigger(GravityFlipHash);
        }
    }
}
