-- 0058_launch_email_wording: the launch email leads with the shop, not "set your password" (which reads like phishing to
-- spam filters). Only while it still has its original wording.
update public.email_campaigns
set body = E'Saudagar Perfumers has a new website, made to be faster and easier to use. If you had an account with us, it has moved along with your past orders.\n\nThe first time you sign in, choose Continue with Google, or use the forgot password link on the sign-in page.\n\nIf you ordered without an account, you can follow your order at any time with your order number and email address.',
    button_label = 'Visit our new website', button_path = '/', updated_at = now()
where status = 'draft' and button_path = '/my-account/lost-password/' and body like 'Saudagar Perfumers has a new website, made to be faster%set a new password using the same email%';
