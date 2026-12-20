using UnityEngine;
using FlipWorld.Core;

namespace FlipWorld.Player
{
    public class PlayerController : MonoBehaviour
    {
        [Header("References")]
        [SerializeField] private Transform cameraTransform;
        [SerializeField] private Transform characterModel;

        [Header("Rotation")]
        [SerializeField] private float rotationSpeed = 15f;

        private PlayerMotor _motor;
        private GravityController _gravity;
        private GravityTransitionSystem _transition;
        private CharacterAnimationController _animator;
        private InputController _input;

        private Vector3 _lastFacingDirection;

        private void Awake()
        {
            _motor = GetComponent<PlayerMotor>();
            _gravity = GetComponent<GravityController>();
            _transition = GetComponent<GravityTransitionSystem>();
            _animator = GetComponentInChildren<CharacterAnimationController>();
            _input = GetComponent<InputController>();
        }

        private void Start()
        {
            _lastFacingDirection = transform.forward;
        }

        private void Update()
        {
            HandleInput();
            RotateCharacterModel();
            UpdateAnimator();
        }

        private void HandleInput()
        {
            Vector2 raw = _input.MoveInput;
            Vector3 worldMove = ConvertToWorldMovement(raw);
            _motor.SetMoveInput(worldMove);

            _motor.SetJumpHeld(_input.JumpHeld);
            if (_input.JumpPressed) _motor.RequestJump();
            if (_input.DashPressed) _motor.RequestDash();

            if (_input.FlipUp) TryFlip(GravityAxis.Up);
            if (_input.FlipDown) TryFlip(GravityAxis.Down);
            if (_input.FlipLeft) TryFlip(GravityAxis.Left);
            if (_input.FlipRight) TryFlip(GravityAxis.Right);
            if (_input.FlipForward) TryFlip(GravityAxis.Forward);
            if (_input.FlipBack) TryFlip(GravityAxis.Back);

            if (_input.FlipToggle) TryFlipToggle();
        }

        private void TryFlip(GravityAxis axis)
        {
            _transition.TryFlipGravity(axis);
        }

        private void TryFlipToggle()
        {
            GravityAxis current = _gravity.CurrentAxis;
            GravityAxis opposite = current switch
            {
                GravityAxis.Down => GravityAxis.Up,
                GravityAxis.Up => GravityAxis.Down,
                GravityAxis.Left => GravityAxis.Right,
                GravityAxis.Right => GravityAxis.Left,
                GravityAxis.Forward => GravityAxis.Back,
                GravityAxis.Back => GravityAxis.Forward,
                _ => GravityAxis.Up
            };
            _transition.TryFlipGravity(opposite);
        }

        private Vector3 ConvertToWorldMovement(Vector2 input)
        {
            if (input.sqrMagnitude < 0.01f) return Vector3.zero;
            if (cameraTransform == null) return new Vector3(input.x, 0, input.y);

            Vector3 camForward = _gravity.ProjectOnGravityPlane(cameraTransform.forward).normalized;
            Vector3 camRight = _gravity.ProjectOnGravityPlane(cameraTransform.right).normalized;

            if (camForward.sqrMagnitude < 0.01f)
                camForward = _gravity.ProjectOnGravityPlane(cameraTransform.up).normalized;

            return (camForward * input.y + camRight * input.x).normalized;
        }

        private void RotateCharacterModel()
        {
            if (characterModel == null) return;

            Vector3 moveDir = _gravity.ProjectOnGravityPlane(_motor.Velocity);
            if (moveDir.sqrMagnitude > 0.1f)
                _lastFacingDirection = moveDir.normalized;

            Quaternion gravityOrientation = _transition.IsTransitioning
                ? _transition.CurrentOrientation
                : Quaternion.FromToRotation(Vector3.up, _gravity.UpDirection);

            Quaternion localForward = Quaternion.LookRotation(
                Vector3.ProjectOnPlane(_lastFacingDirection, _gravity.UpDirection).normalized,
                _gravity.UpDirection
            );

            Quaternion target = localForward;
            characterModel.rotation = Quaternion.Slerp(characterModel.rotation, target, rotationSpeed * Time.deltaTime);
        }

        private void UpdateAnimator()
        {
            if (_animator == null) return;

            _animator.SetGrounded(_motor.IsGrounded);
            _animator.SetSpeed(_motor.NormalizedSpeed);
            _animator.SetFalling(Vector3.Dot(_motor.Velocity, _gravity.UpDirection) < -1f && !_motor.IsGrounded);
            _animator.SetDashing(_motor.IsDashing);
        }
    }
}
